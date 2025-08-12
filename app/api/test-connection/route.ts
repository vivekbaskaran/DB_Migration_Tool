import { type NextRequest, NextResponse } from "next/server"
import { Client } from "pg"

function buildConnectionString(config: { environment: string; tenantId: string }) {
  const { environment, tenantId } = config

  // Get password from environment variables
  const passwordKey = `${environment.toUpperCase()}_DB_PASSWORD`
  const password = process.env[passwordKey]

  if (!password) {
    throw new Error(`Environment variable ${passwordKey} is not set`)
  }

  // Determine username based on environment
  const username = `${environment}User`

  // Determine host based on environment
  const host = environment === "prod" ? process.env.PROD_DB_HOST || "prod-host" : "localhost"

  // Build database name with padded tenant ID
  const database = `kb${tenantId.padStart(4, "0")}`

  return {
    host,
    port: 5432,
    database,
    user: username,
    password,
  }
}

export async function POST(request: NextRequest) {
  try {
    const { config, type } = await request.json()

    const connectionConfig = buildConnectionString(config)

    const client = new Client(connectionConfig)

    await client.connect()

    // Test basic query
    const result = await client.query("SELECT NOW()")

    await client.end()

    return NextResponse.json({
      success: true,
      message: `${type} database connection successful`,
      timestamp: result.rows[0].now,
      connectionInfo: {
        host: connectionConfig.host,
        database: connectionConfig.database,
        user: connectionConfig.user,
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Connection failed",
      },
      { status: 400 },
    )
  }
}
