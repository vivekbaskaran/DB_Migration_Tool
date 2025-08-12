import { type NextRequest, NextResponse } from "next/server"
import { Client } from "pg"
import fs from "fs/promises"
import path from "path"
import { parse } from "csv-parse/sync"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const csvFile = formData.get("csvFile") as File

    if (!csvFile) {
      return NextResponse.json({ success: false, error: "No CSV file provided" }, { status: 400 })
    }

    // Read CSV file
    const csvBuffer = await csvFile.arrayBuffer()
    const csvContent = Buffer.from(csvBuffer).toString("utf-8")

    // Parse CSV
    let records: any[]
    try {
      records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      })
    } catch (parseError) {
      return NextResponse.json({ success: false, error: "Invalid CSV format" }, { status: 400 })
    }

    if (records.length === 0) {
      return NextResponse.json({ success: false, error: "CSV file is empty" }, { status: 400 })
    }

    // Validate required columns
    const requiredColumns = ["embedding_id", "collection_id", "embedding", "metadata", "content"]
    const csvColumns = Object.keys(records[0])
    const missingColumns = requiredColumns.filter((col) => !csvColumns.includes(col))

    if (missingColumns.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Missing required columns: ${missingColumns.join(", ")}`,
        },
        { status: 400 },
      )
    }

    // Load configuration
    const configPath = path.join(process.cwd(), "migration-config.json")
    const configData = await fs.readFile(configPath, "utf-8")
    const config = JSON.parse(configData)

    // Connect to destination database
    const client = new Client({
      host: config.destination.host,
      port: Number.parseInt(config.destination.port),
      database: config.destination.database,
      user: config.destination.username,
      password: config.destination.password,
    })

    await client.connect()

    // Create tables if they don't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${config.tables.embeddingTable} (
        ${config.tables.embeddingIdColumn} UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        collection_id UUID,
        embedding VECTOR(1536),
        metadata JSONB,
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS ${config.tables.collectionTable} (
        ${config.tables.collectionIdColumn} UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255),
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    let recordsProcessed = 0
    let recordsInserted = 0
    let recordsUpdated = 0
    const errors: string[] = []
    const collectionMap = new Map()

    // Process records in batches
    const batchSize = 100
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize)

      for (const record of batch) {
        try {
          recordsProcessed++

          // Parse embedding vector
          let embeddingVector: number[]
          try {
            if (typeof record.embedding === "string") {
              // Handle string format like "[0.1, 0.2, 0.3]"
              const cleanedEmbedding = record.embedding.replace(/^\[|\]$/g, "")
              embeddingVector = cleanedEmbedding.split(",").map((val: string) => Number.parseFloat(val.trim()))
            } else if (Array.isArray(record.embedding)) {
              embeddingVector = record.embedding
            } else {
              throw new Error("Invalid embedding format")
            }
          } catch (embeddingError) {
            errors.push(`Row ${recordsProcessed}: Invalid embedding format`)
            continue
          }

          // Parse metadata
          let metadata: any
          try {
            if (typeof record.metadata === "string") {
              metadata = JSON.parse(record.metadata)
            } else {
              metadata = record.metadata
            }
          } catch (metadataError) {
            errors.push(`Row ${recordsProcessed}: Invalid metadata JSON`)
            continue
          }

          // Handle collection
          const collectionId = record.collection_id
          if (record.collection_name && !collectionMap.has(record.collection_id)) {
            try {
              const collectionResult = await client.query(
                `INSERT INTO ${config.tables.collectionTable} 
                 (${config.tables.collectionIdColumn}, name, description) 
                 VALUES ($1, $2, $3) 
                 ON CONFLICT (${config.tables.collectionIdColumn}) DO UPDATE SET
                 name = EXCLUDED.name,
                 description = EXCLUDED.description,
                 updated_at = CURRENT_TIMESTAMP
                 RETURNING ${config.tables.collectionIdColumn}`,
                [record.collection_id, record.collection_name, record.collection_description || null],
              )
              collectionMap.set(record.collection_id, collectionResult.rows[0][config.tables.collectionIdColumn])
            } catch (collectionError) {
              errors.push(`Row ${recordsProcessed}: Failed to insert/update collection`)
              continue
            }
          }

          // Insert/Update embedding record
          try {
            const embeddingResult = await client.query(
              `INSERT INTO ${config.tables.embeddingTable} 
               (${config.tables.embeddingIdColumn}, collection_id, embedding, metadata, content) 
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (${config.tables.embeddingIdColumn}) DO UPDATE SET
               collection_id = EXCLUDED.collection_id,
               embedding = EXCLUDED.embedding,
               metadata = EXCLUDED.metadata,
               content = EXCLUDED.content,
               updated_at = CURRENT_TIMESTAMP`,
              [
                record.embedding_id,
                collectionId,
                `[${embeddingVector.join(",")}]`, // Format for PostgreSQL vector
                JSON.stringify(metadata),
                record.content,
              ],
            )

            if (embeddingResult.rowCount === 1) {
              recordsInserted++
            } else {
              recordsUpdated++
            }
          } catch (embeddingError) {
            errors.push(`Row ${recordsProcessed}: Failed to insert/update embedding - ${embeddingError}`)
            continue
          }
        } catch (error) {
          errors.push(`Row ${recordsProcessed}: Unexpected error - ${error}`)
        }
      }
    }

    await client.end()

    return NextResponse.json({
      success: true,
      recordsProcessed,
      recordsInserted,
      recordsUpdated,
      errors: errors.slice(0, 10), // Limit errors to first 10
      filename: csvFile.name,
    })
  } catch (error) {
    console.error("CSV upload error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 },
    )
  }
}

// Increase the body size limit for file uploads
export const runtime = "nodejs"
export const maxDuration = 300 // 5 minutes
