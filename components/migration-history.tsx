"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Eye, Download, Trash2, Calendar, Clock, Database } from "lucide-react"

interface MigrationRecord {
  id: string
  startTime: string
  endTime?: string
  status: "completed" | "failed" | "running" | "paused"
  sourceExecId: string
  destinationExecId: string
  recordsMigrated: number
  filesMigrated: number
  dataTransferred: string
  duration?: string
  error?: string
}

export function MigrationHistory() {
  const [migrations, setMigrations] = useState<MigrationRecord[]>([])
  const [selectedMigration, setSelectedMigration] = useState<MigrationRecord | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchMigrationHistory()
  }, [])

  const fetchMigrationHistory = async () => {
    try {
      const response = await fetch("/api/migration-history")
      const data = await response.json()
      setMigrations(data.migrations || [])
    } catch (error) {
      console.error("Failed to fetch migration history:", error)
    } finally {
      setLoading(false)
    }
  }

  const deleteMigration = async (id: string) => {
    try {
      await fetch(`/api/migration-history/${id}`, { method: "DELETE" })
      setMigrations((prev) => prev.filter((m) => m.id !== id))
    } catch (error) {
      console.error("Failed to delete migration record:", error)
    }
  }

  const downloadReport = async (id: string) => {
    try {
      const response = await fetch(`/api/migration-report/${id}`)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `migration-report-${id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Failed to download report:", error)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: "default",
      failed: "destructive",
      running: "secondary",
      paused: "outline",
    } as const

    return <Badge variant={variants[status as keyof typeof variants] || "secondary"}>{status.toUpperCase()}</Badge>
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <Database className="w-8 h-8 mx-auto mb-2 animate-pulse" />
            <p>Loading migration history...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Migration History
          </CardTitle>
          <CardDescription>View and manage previous database migration operations</CardDescription>
        </CardHeader>
        <CardContent>
          {migrations.length === 0 ? (
            <div className="text-center py-8">
              <Database className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No migrations found</h3>
              <p className="text-muted-foreground">Start your first migration to see history here.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Migration ID</TableHead>
                  <TableHead>Start Time</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Files</TableHead>
                  <TableHead>Data Size</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {migrations.map((migration) => (
                  <TableRow key={migration.id}>
                    <TableCell className="font-mono text-sm">{migration.id.substring(0, 8)}...</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        {formatDate(migration.startTime)}
                      </div>
                    </TableCell>
                    <TableCell>{migration.duration || "N/A"}</TableCell>
                    <TableCell>{getStatusBadge(migration.status)}</TableCell>
                    <TableCell>{migration.recordsMigrated.toLocaleString()}</TableCell>
                    <TableCell>{migration.filesMigrated.toLocaleString()}</TableCell>
                    <TableCell>{migration.dataTransferred}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => setSelectedMigration(migration)}>
                              <Eye className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Migration Details</DialogTitle>
                              <DialogDescription>
                                Detailed information about migration {selectedMigration?.id}
                              </DialogDescription>
                            </DialogHeader>
                            {selectedMigration && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <h4 className="font-medium mb-2">Source</h4>
                                    <p className="text-sm text-muted-foreground">
                                      Exec ID: {selectedMigration.sourceExecId}
                                    </p>
                                  </div>
                                  <div>
                                    <h4 className="font-medium mb-2">Destination</h4>
                                    <p className="text-sm text-muted-foreground">
                                      Exec ID: {selectedMigration.destinationExecId}
                                    </p>
                                  </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                  <div>
                                    <h4 className="font-medium mb-2">Records Migrated</h4>
                                    <p className="text-2xl font-bold">
                                      {selectedMigration.recordsMigrated.toLocaleString()}
                                    </p>
                                  </div>
                                  <div>
                                    <h4 className="font-medium mb-2">Files Migrated</h4>
                                    <p className="text-2xl font-bold">
                                      {selectedMigration.filesMigrated.toLocaleString()}
                                    </p>
                                  </div>
                                  <div>
                                    <h4 className="font-medium mb-2">Data Transferred</h4>
                                    <p className="text-2xl font-bold">{selectedMigration.dataTransferred}</p>
                                  </div>
                                </div>
                                {selectedMigration.error && (
                                  <div>
                                    <h4 className="font-medium mb-2 text-red-600">Error Details</h4>
                                    <p className="text-sm bg-red-50 p-3 rounded border text-red-800">
                                      {selectedMigration.error}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        <Button variant="ghost" size="sm" onClick={() => downloadReport(migration.id)}>
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteMigration(migration.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
