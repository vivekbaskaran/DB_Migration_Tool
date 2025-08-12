import { type NextRequest, NextResponse } from "next/server"
import { Client } from "pg"
import fs from "fs/promises"
import path from "path"
import AWS from "aws-sdk"

function buildConnectionString(environment: string, tenantId: string) {
  const username = `${environment}User`
  const password = process.env[`${environment.toUpperCase()}_DB_PASSWORD`]
  const host = environment === "prod" ? process.env.PROD_DB_HOST || "prod-host" : "localhost"
  const dbName = `kb${tenantId.padStart(4, "0")}`

  return `postgres://${username}:${password}@${host}:5432/${dbName}?schema=public`
}

export async function POST(request: NextRequest) {
  try {
    const { transferAll = true } = await request.json()

    // Load configuration
    const configPath = path.join(process.cwd(), "migration-config.json")
    const configData = await fs.readFile(configPath, "utf-8")
    const config = JSON.parse(configData)

    const sourceConnectionString = buildConnectionString(config.source.environment, config.source.tenantId)
    const destConnectionString = buildConnectionString(config.destination.environment, config.destination.tenantId)

    const sourceClient = new Client({ connectionString: sourceConnectionString })
    const destClient = new Client({ connectionString: destConnectionString })

    await sourceClient.connect()
    await destClient.connect()

    const sourceEmbeddingTable = `${config.source.executionId}_embedding`
    const sourceCollectionTable = `${config.source.executionId}_collection`
    const destEmbeddingTable = `${config.destination.executionId}_embedding`
    const destCollectionTable = `${config.destination.executionId}_collection`

    const collectionQuery = `
      SELECT DISTINCT collection_id 
      FROM ${sourceEmbeddingTable} 
      WHERE collection_id IS NOT NULL
    `
    const collectionResult = await sourceClient.query(collectionQuery)

    if (collectionResult.rows.length === 0) {
      await sourceClient.end()
      await destClient.end()
      return NextResponse.json({
        success: false,
        error: "No collection IDs found in source embedding table",
      })
    }

    // Create destination collection table
    await destClient.query(`
      CREATE TABLE IF NOT EXISTS ${destCollectionTable} (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create destination embedding table
    await destClient.query(`
      CREATE TABLE IF NOT EXISTS ${destEmbeddingTable} (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        collection_id UUID,
        embedding VECTOR(1536),
        documents TEXT,
        cmetadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    let collectionsCreated = 0
    const collectionMap = new Map()

    for (const row of collectionResult.rows) {
      const collectionId = row.collection_id

      // Get collection details from source
      const sourceCollectionQuery = `
        SELECT * FROM ${sourceCollectionTable} WHERE id = $1
      `
      const sourceCollection = await sourceClient.query(sourceCollectionQuery, [collectionId])

      if (sourceCollection.rows.length > 0) {
        const collection = sourceCollection.rows[0]

        // Insert into destination collection table
        const newCollectionResult = await destClient.query(
          `INSERT INTO ${destCollectionTable} (name, description) 
           VALUES ($1, $2) 
           RETURNING id`,
          [collection.name, collection.description],
        )

        const newCollectionId = newCollectionResult.rows[0].id
        collectionMap.set(collectionId, newCollectionId)
        collectionsCreated++
      }
    }

    const embeddingQuery = `
      SELECT id, collection_id, embedding, documents, cmetadata
      FROM ${sourceEmbeddingTable}
    `
    const embeddingResult = await sourceClient.query(embeddingQuery)

    let transferredCount = 0

    for (const row of embeddingResult.rows) {
      const newCollectionId = collectionMap.get(row.collection_id)

      await destClient.query(
        `INSERT INTO ${destEmbeddingTable} 
         (collection_id, embedding, documents, cmetadata) 
         VALUES ($1, $2, $3, $4)`,
        [newCollectionId, row.embedding, row.documents, row.cmetadata],
      )

      transferredCount++
    }

    let s3TransferResult = { success: true, filesTransferred: 0 }
    if (config.s3 && config.s3.accessKey) {
      s3TransferResult = await transferS3Files(config)
    }

    await sourceClient.end()
    await destClient.end()

    return NextResponse.json({
      success: true,
      transferredCount,
      collectionsCreated,
      s3FilesTransferred: s3TransferResult.filesTransferred,
      message: `Successfully transferred ${transferredCount} embedding records with ${collectionsCreated} collections and ${s3TransferResult.filesTransferred} S3 files`,
    })
  } catch (error) {
    console.error("Transfer error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Transfer failed",
      },
      { status: 500 },
    )
  }
}

async function transferS3Files(config: any) {
  try {
    const s3 = new AWS.S3({
      accessKeyId: config.s3.accessKey,
      secretAccessKey: config.s3.secretKey,
      region: config.s3.region,
    })

    const sourcePrefix = `${config.s3.sourceJobId}/media/`
    const destPrefix = `${config.s3.destinationJobId}/media/`

    // List objects in source bucket
    const listParams = {
      Bucket: config.s3.sourceBucket,
      Prefix: sourcePrefix,
    }

    const objects = await s3.listObjectsV2(listParams).promise()
    let filesTransferred = 0

    if (objects.Contents) {
      for (const object of objects.Contents) {
        if (object.Key) {
          // Copy object to destination
          const copyParams = {
            Bucket: config.s3.destinationBucket,
            CopySource: `${config.s3.sourceBucket}/${object.Key}`,
            Key: object.Key.replace(sourcePrefix, destPrefix),
          }

          await s3.copyObject(copyParams).promise()
          filesTransferred++
        }
      }
    }

    return { success: true, filesTransferred }
  } catch (error) {
    console.error("S3 transfer error:", error)
    return { success: false, filesTransferred: 0 }
  }
}
