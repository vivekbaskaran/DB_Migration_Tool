import { type NextRequest, NextResponse } from "next/server"
import { Client } from "pg"
import fs from "fs/promises"
import path from "path"

export async function POST(request: NextRequest) {
  try {
    const { embeddingId } = await request.json()

    // Load configuration
    const configPath = path.join(process.cwd(), "migration-config.json")
    const configData = await fs.readFile(configPath, "utf-8")
    const config = JSON.parse(configData)

    const client = new Client({
      host: config.source.host,
      port: Number.parseInt(config.source.port),
      database: config.source.database,
      user: config.source.username,
      password: config.source.password,
    })

    await client.connect()

    // Query with join to get collection information
    const query = `
      SELECT 
        e.${config.tables.embeddingIdColumn} as embedding_id,
        c.${config.tables.collectionIdColumn} as collection_id,
        e.embedding,
        e.metadata,
        e.content,
        e.created_at,
        e.updated_at,
        c.name as collection_name,
        c.description as collection_description
      FROM ${config.tables.embeddingTable} e
      LEFT JOIN ${config.tables.collectionTable} c 
        ON e.collection_id = c.${config.tables.collectionIdColumn}
      WHERE e.${config.tables.embeddingIdColumn} = $1
    `

    const result = await client.query(query, [embeddingId])
    await client.end()

    return NextResponse.json({
      success: true,
      data: result.rows,
      count: result.rows.length,
    })
  } catch (error) {
    console.error("Query error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Query failed",
      },
      { status: 500 },
    )
  }
}
