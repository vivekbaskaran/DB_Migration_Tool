import { type NextRequest, NextResponse } from "next/server"
import fs from "fs/promises"
import path from "path"

export async function POST(request: NextRequest) {
  try {
    const config = await request.json()

    const environments = [config.source?.environment, config.destination?.environment].filter(Boolean)
    const missingEnvVars = []

    for (const env of environments) {
      const passwordKey = `${env.toUpperCase()}_DB_PASSWORD`
      if (!process.env[passwordKey]) {
        missingEnvVars.push(passwordKey)
      }
    }

    if (missingEnvVars.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Missing environment variables: ${missingEnvVars.join(", ")}. Please set these in your Project Settings.`,
        },
        { status: 400 },
      )
    }

    // In a real application, you'd save this to a secure database
    // For demo purposes, we'll save to a local file
    const configPath = path.join(process.cwd(), "migration-config.json")
    await fs.writeFile(configPath, JSON.stringify(config, null, 2))

    return NextResponse.json({
      success: true,
      message: "Configuration saved successfully",
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to save configuration",
      },
      { status: 500 },
    )
  }
}
