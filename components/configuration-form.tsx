"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Database, Cloud, Save, TestTube } from "lucide-react"

interface ConfigurationFormProps {
  onConfigSaved: () => void
}

export function ConfigurationForm({ onConfigSaved }: ConfigurationFormProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState({
    source: {
      environment: "",
      tenantId: "",
    },
    destination: {
      environment: "",
      tenantId: "",
    },
    tables: {
      sourceJobId: "",
      destinationJobId: "",
    },
    s3: {
      accessKey: "",
      secretKey: "",
      region: "us-east-1",
      sourceBucket: "",
      destinationBucket: "",
      sourceJobId: "",
      destinationJobId: "",
    },
  })

  const handleInputChange = (section: string, field: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: value,
      },
    }))
  }

  const testConnection = async (type: "source" | "destination") => {
    setLoading(true)
    try {
      const response = await fetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: config[type], type }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Connection Successful",
          description: `${type} database connection established successfully.`,
        })
      } else {
        toast({
          title: "Connection Failed",
          description: result.error,
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Connection Error",
        description: "Failed to test database connection",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const saveConfiguration = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/save-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      if (response.ok) {
        toast({
          title: "Configuration Saved",
          description: "Database configuration saved successfully.",
        })
        onConfigSaved()
      } else {
        throw new Error("Failed to save configuration")
      }
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to save configuration",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Source Database Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-600" />
            Source Database (Test DB)
          </CardTitle>
          <CardDescription>Configure the source database environment and tenant</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="source-environment">Environment</Label>
              <Select
                value={config.source.environment}
                onValueChange={(value) => handleInputChange("source", "environment", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select environment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="test">Test</SelectItem>
                  <SelectItem value="stage">Stage</SelectItem>
                  <SelectItem value="prod">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="source-tenant-id">Tenant ID</Label>
              <Input
                id="source-tenant-id"
                value={config.source.tenantId}
                onChange={(e) => handleInputChange("source", "tenantId", e.target.value)}
                placeholder="e.g., 0001, 0002"
              />
            </div>
          </div>
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            <strong>Connection String Preview:</strong>
            <br />
            {config.source.environment && config.source.tenantId ? (
              <code className="text-xs">
                postgres://{config.source.environment}User:PASSWORD_FROM_ENV@
                {config.source.environment === "prod" ? "prod-host" : "localhost"}:5432/kb{config.source.tenantId}
                ?schema=public
              </code>
            ) : (
              <span className="text-gray-400">Select environment and enter tenant ID to see connection string</span>
            )}
          </div>
          <Button
            onClick={() => testConnection("source")}
            disabled={loading || !config.source.environment || !config.source.tenantId}
            variant="outline"
            className="w-full"
          >
            <TestTube className="w-4 h-4 mr-2" />
            Test Source Connection
          </Button>
        </CardContent>
      </Card>

      {/* Destination Database Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-green-600" />
            Destination Database (Demo DB)
          </CardTitle>
          <CardDescription>Configure the destination database environment and tenant</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="dest-environment">Environment</Label>
              <Select
                value={config.destination.environment}
                onValueChange={(value) => handleInputChange("destination", "environment", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select environment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="test">Test</SelectItem>
                  <SelectItem value="stage">Stage</SelectItem>
                  <SelectItem value="prod">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="dest-tenant-id">Tenant ID</Label>
              <Input
                id="dest-tenant-id"
                value={config.destination.tenantId}
                onChange={(e) => handleInputChange("destination", "tenantId", e.target.value)}
                placeholder="e.g., 0001, 0002"
              />
            </div>
          </div>
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            <strong>Connection String Preview:</strong>
            <br />
            {config.destination.environment && config.destination.tenantId ? (
              <code className="text-xs">
                postgres://{config.destination.environment}User:PASSWORD_FROM_ENV@
                {config.destination.environment === "prod" ? "prod-host" : "localhost"}:5432/kb
                {config.destination.tenantId}?schema=public
              </code>
            ) : (
              <span className="text-gray-400">Select environment and enter tenant ID to see connection string</span>
            )}
          </div>
          <Button
            onClick={() => testConnection("destination")}
            disabled={loading || !config.destination.environment || !config.destination.tenantId}
            variant="outline"
            className="w-full"
          >
            <TestTube className="w-4 h-4 mr-2" />
            Test Destination Connection
          </Button>
        </CardContent>
      </Card>

      {/* Table Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-purple-600" />
            Migration Table Info
          </CardTitle>
          <CardDescription>Specify the execution IDs for source and destination table construction</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="source-execution-id">Source Execution ID</Label>
              <Input
                id="source-execution-id"
                value={config.tables?.sourceJobId || ""}
                onChange={(e) => handleInputChange("tables", "sourceJobId", e.target.value)}
                placeholder="e.g., 0a7b73b5-38a2-490d-a4b3-24758452525e"
              />
            </div>
            <div>
              <Label htmlFor="destination-execution-id">Destination Execution ID</Label>
              <Input
                id="destination-execution-id"
                value={config.tables?.destinationJobId || ""}
                onChange={(e) => handleInputChange("tables", "destinationJobId", e.target.value)}
                placeholder="e.g., 1b8c84c6-49b3-501e-b5c4-35869563636f"
              />
            </div>
          </div>

          {/* Table Name Preview Section */}
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            <strong>Table Names Preview:</strong>
            <br />
            {config.tables?.sourceJobId ? (
              <div className="mt-2">
                <div>
                  <strong>Source Tables:</strong>
                </div>
                <code className="text-xs block ml-2">• {config.tables.sourceJobId}_embedding</code>
                <code className="text-xs block ml-2">• {config.tables.sourceJobId}_collection</code>
              </div>
            ) : (
              <span className="text-gray-400">Enter source execution ID to see table names</span>
            )}

            {config.tables?.destinationJobId ? (
              <div className="mt-2">
                <div>
                  <strong>Destination Tables:</strong>
                </div>
                <code className="text-xs block ml-2">• {config.tables.destinationJobId}_embedding</code>
                <code className="text-xs block ml-2">• {config.tables.destinationJobId}_collection</code>
              </div>
            ) : (
              <span className="text-gray-400 block mt-1">Enter destination execution ID to see table names</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* S3 Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-orange-600" />
            S3 Configuration
          </CardTitle>
          <CardDescription>Configure S3 settings for media file migration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="s3-access-key">Access Key</Label>
              <Input
                id="s3-access-key"
                value={config.s3.accessKey}
                onChange={(e) => handleInputChange("s3", "accessKey", e.target.value)}
                placeholder="AKIA..."
              />
            </div>
            <div>
              <Label htmlFor="s3-secret-key">Secret Key</Label>
              <Input
                id="s3-secret-key"
                type="password"
                value={config.s3.secretKey}
                onChange={(e) => handleInputChange("s3", "secretKey", e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="s3-region">Region</Label>
              <Input
                id="s3-region"
                value={config.s3.region}
                onChange={(e) => handleInputChange("s3", "region", e.target.value)}
                placeholder="us-east-1"
              />
            </div>
            <div>
              <Label htmlFor="s3-source-bucket">Source Bucket</Label>
              <Input
                id="s3-source-bucket"
                value={config.s3.sourceBucket}
                onChange={(e) => handleInputChange("s3", "sourceBucket", e.target.value)}
                placeholder="test-bucket"
              />
            </div>
            <div>
              <Label htmlFor="s3-dest-bucket">Destination Bucket</Label>
              <Input
                id="s3-dest-bucket"
                value={config.s3.destinationBucket}
                onChange={(e) => handleInputChange("s3", "destinationBucket", e.target.value)}
                placeholder="demo-bucket"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="s3-source-job-id">Source Job ID</Label>
              <Input
                id="s3-source-job-id"
                value={config.s3.sourceJobId}
                onChange={(e) => handleInputChange("s3", "sourceJobId", e.target.value)}
                placeholder="e.g., job-123-abc"
              />
            </div>
            <div>
              <Label htmlFor="s3-dest-job-id">Destination Job ID</Label>
              <Input
                id="s3-dest-job-id"
                value={config.s3.destinationJobId}
                onChange={(e) => handleInputChange("s3", "destinationJobId", e.target.value)}
                placeholder="e.g., job-456-def"
              />
            </div>
          </div>

          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            <strong>S3 Media Paths Preview:</strong>
            <br />
            {config.s3.sourceJobId && config.s3.sourceBucket ? (
              <div className="mt-2">
                <div>
                  <strong>Source Path:</strong>
                </div>
                <code className="text-xs block ml-2">
                  s3://{config.s3.sourceBucket}/{config.s3.sourceJobId}/media/
                </code>
              </div>
            ) : (
              <span className="text-gray-400">Enter source bucket and job ID to see source path</span>
            )}

            {config.s3.destinationJobId && config.s3.destinationBucket ? (
              <div className="mt-2">
                <div>
                  <strong>Destination Path:</strong>
                </div>
                <code className="text-xs block ml-2">
                  s3://{config.s3.destinationBucket}/{config.s3.destinationJobId}/media/
                </code>
              </div>
            ) : (
              <span className="text-gray-400 block mt-1">
                Enter destination bucket and job ID to see destination path
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex justify-end">
        <Button onClick={saveConfiguration} disabled={loading} size="lg">
          <Save className="w-4 h-4 mr-2" />
          Save Configuration
        </Button>
      </div>
    </div>
  )
}
