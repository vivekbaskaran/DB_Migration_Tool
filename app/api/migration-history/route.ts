import { NextResponse } from "next/server"

export async function GET() {
  try {
    // In a real application, you'd fetch this from your database
    // For demo purposes, we'll return mock data
    const mockMigrations = [
      {
        id: "mig_1234567890abcdef",
        startTime: "2024-01-15T10:30:00Z",
        endTime: "2024-01-15T11:45:00Z",
        status: "completed",
        sourceExecId: "test_exec_001",
        destinationExecId: "demo_exec_001",
        recordsMigrated: 15420,
        filesMigrated: 1250,
        dataTransferred: "2.4 GB",
        duration: "1h 15m",
      },
      {
        id: "mig_abcdef1234567890",
        startTime: "2024-01-14T14:20:00Z",
        endTime: "2024-01-14T14:35:00Z",
        status: "failed",
        sourceExecId: "test_exec_002",
        destinationExecId: "demo_exec_002",
        recordsMigrated: 0,
        filesMigrated: 0,
        dataTransferred: "0 MB",
        duration: "15m",
        error: "Connection timeout to destination database",
      },
      {
        id: "mig_567890abcdef1234",
        startTime: "2024-01-13T09:15:00Z",
        endTime: "2024-01-13T10:30:00Z",
        status: "completed",
        sourceExecId: "test_exec_003",
        destinationExecId: "demo_exec_003",
        recordsMigrated: 8750,
        filesMigrated: 650,
        dataTransferred: "1.8 GB",
        duration: "1h 15m",
      },
    ]

    return NextResponse.json({
      success: true,
      migrations: mockMigrations,
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch migration history",
      },
      { status: 500 },
    )
  }
}
