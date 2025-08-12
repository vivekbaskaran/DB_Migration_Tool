"use client"

import { Label } from "@/components/ui/label"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Download, FileText } from "lucide-react"

interface ExportResult {
  success: boolean
  filename?: string
  recordCount?: number
  downloadUrl?: string
  error?: string
}

export function CsvExportPanel() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [exportResult, setExportResult] = useState<ExportResult | null>(null)
  const [filters, setFilters] = useState({
    limit: "1000",
  })

  const exportToCsv = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/export-embedding-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filters }),
      })

      const result = await response.json()

      if (result.success) {
        setExportResult(result)
        toast({
          title: "Export Successful",
          description: `Exported ${result.recordCount} records to CSV`,
        })
      } else {
        toast({
          title: "Export Failed",
          description: result.error,
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Export Error",
        description: "Failed to export embedding data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const downloadCsv = () => {
    if (exportResult?.downloadUrl) {
      const link = document.createElement("a")
      link.href = exportResult.downloadUrl
      link.download = exportResult.filename || "embeddings.csv"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            CSV Export Configuration
          </CardTitle>
          <CardDescription>
            Export embedding table data (ID, collection_id, embedding, documents, cmetadata) with collection UUIDs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="limit">Record Limit</Label>
              <Input
                id="limit"
                value={filters.limit}
                onChange={(e) => setFilters((prev) => ({ ...prev, limit: e.target.value }))}
                placeholder="1000"
                type="number"
              />
            </div>
            <div className="flex items-end">
              <Button onClick={exportToCsv} disabled={loading} className="w-full">
                <Download className="w-4 h-4 mr-2" />
                {loading ? "Exporting..." : "Export to CSV"}
              </Button>
            </div>
          </div>

          {exportResult && exportResult.success && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-green-800">Export Completed</h4>
                  <p className="text-sm text-green-600">
                    {exportResult.recordCount} records exported to {exportResult.filename}
                  </p>
                </div>
                <Button onClick={downloadCsv} variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
