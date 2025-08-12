import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const migrationId = params.id

    // In a real application, you'd fetch this from your database
    // For demo purposes, we'll return mock data
    const mockStatus = {
      id: migrationId,
      status: "running",
      progress: Math.min(Math.floor(Math.random() * 100), 95),
      currentStep: "Migrating embedding collections...",
      steps: [
        { name: "Validate Configurations", status: "completed", progress: 100 },
        { name: "Create Destination Job Config", status: "completed", progress: 100 },
        { name: "Migrate KB Data", status: "running", progress: 75 },
        { name: "Transform Embedding Collections", status: "pending", progress: 0 },
        { name: "Extract Media Metadata", status: "pending", progress: 0 },
        { name: "Transfer S3 Media Files", status: "pending", progress: 0 },
        { name: "Verify Migration", status: "pending", progress: 0 },
      ],
      logs: [
        "[2024-01-15 10:30:00] Migration started",
        "[2024-01-15 10:30:05] Validating source database connection...",
        "[2024-01-15 10:30:10] Source database connection successful",
        "[2024-01-15 10:30:15] Validating destination database connection...",
        "[2024-01-15 10:30:20] Destination database connection successful",
        "[2024-01-15 10:30:25] Creating destination job configuration...",
        "[2024-01-15 10:30:30] Destination job configuration created",
        "[2024-01-15 10:30:35] Starting KB data migration...",
        "[2024-01-15 10:30:40] Migrating embedding records: 1234/1600 completed",
      ],
    }

    return NextResponse.json(mockStatus)
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch migration status",
      },
      { status: 500 },
    )
  }
}
