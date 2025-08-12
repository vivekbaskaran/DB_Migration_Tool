import { type NextRequest, NextResponse } from "next/server"
import { Client } from "pg"
import fs from "fs/promises"
import path from "path"

function buildConnectionString(environment: string, tenantId: string) {
  const username = `${environment}User`
  const password = process.env[`${environment.toUpperCase()}_DB_PASSWORD`]
  const host = environment === "prod" ? process.env.PROD_DB_HOST || "prod-host" : "localhost"
  const dbName = `kb${tenantId.padStart(4, "0")}`

  return `postgres://${username}:${password}@${host}:5432/${dbName}?schema=public`
}

export async function POST(request: NextRequest) {
  try {
    const { filters } = await request.json()

    // Load configuration
    const configPath = path.join(process.cwd(), "migration-config.json")
    const configData = await fs.readFile(configPath, "utf-8")
    const config = JSON.parse(configData)

    const connectionString = buildConnectionString(config.source.environment, config.source.tenantId)
    const client = new Client({ connectionString })

    await client.connect()

    const embeddingTable = `${config.source.executionId}_embedding`
    const collectionTable = `${config.source.executionId}_collection`

    let query = `
      SELECT 
        e.id as embedding_id,
        e.collection_id,
        e.embedding,
        e.documents,
        e.cmetadata,
        c.name as collection_name,
        c.description as collection_description
      FROM ${embeddingTable} e
      LEFT JOIN ${collectionTable} c 
        ON e.collection_id = c.id
      ORDER BY e.id
    `

    const queryParams: any[] = []

    if (filters.limit) {
      query += ` LIMIT $1`
      queryParams.push(Number.parseInt(filters.limit))
    }

    const result = await client.query(query, queryParams)
    await client.end()

    // Convert to CSV
    const csvData = convertToCSV(result.rows)

    // Save CSV file
    const filename = `embeddings_export_${Date.now()}.csv`
    const filePath = path.join(process.cwd(), "public", "exports", filename)

    // Ensure exports directory exists
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, csvData)

    return NextResponse.json({
      success: true,
      filename,
      recordCount: result.rows.length,
      downloadUrl: `/exports/${filename}`,
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Export failed",
      },
      { status: 500 },
    )
  }
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return ""

  const headers = Object.keys(data[0])
  const csvHeaders = headers.join(",")

  const csvRows = data.map((row) => {
    return headers
      .map((header) => {
        const value = row[header]
        if (value === null || value === undefined) return ""

        // Handle arrays (like embeddings) and objects (like metadata)
        if (Array.isArray(value)) {
          return `"[${value.join(",")}]"`
        }
        if (typeof value === "object") {
          return `"${JSON.stringify(value).replace(/"/g, '""')}"`
        }

        // Escape quotes and wrap in quotes if contains comma or quote
        const stringValue = String(value)
        if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
          return `"${stringValue.replace(/"/g, '""')}"`
        }

        return stringValue
      })
      .join(",")
  })

  return [csvHeaders, ...csvRows].join("\n")
}
