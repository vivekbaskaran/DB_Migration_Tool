"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfigurationForm } from "@/components/configuration-form"
import { MigrationDashboard } from "@/components/migration-dashboard"
import { CsvExportPanel } from "@/components/csv-export-panel"
import { CsvUploadPanel } from "@/components/csv-upload-panel"
import { Database, Settings, FileText, Upload } from "lucide-react"

export default function Home() {
  const [activeTab, setActiveTab] = useState("config")

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">DB Migration Tool</h1>
          <p className="text-lg text-gray-600">
            Migrate data from Test DB to Demo DB with embedding and media handling
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="config" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Configuration
            </TabsTrigger>
            <TabsTrigger value="export" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              CSV Export
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              CSV Upload
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <Database className="w-4 h-4" />
              Migration
            </TabsTrigger>
          </TabsList>

          <TabsContent value="config">
            <Card>
              <CardHeader>
                <CardTitle>Database Configuration</CardTitle>
                <CardDescription>
                  Configure source and destination database connections and table settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ConfigurationForm onConfigSaved={() => setActiveTab("export")} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="export">
            <CsvExportPanel />
          </TabsContent>

          <TabsContent value="upload">
            <CsvUploadPanel />
          </TabsContent>

          <TabsContent value="dashboard">
            <MigrationDashboard />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
