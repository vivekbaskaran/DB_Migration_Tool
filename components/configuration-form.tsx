'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Database, Cloud, Save, TestTube, Settings } from 'lucide-react';
import { ENVIRONMENT_OPTIONS, getEnvironmentConfig } from '@/config/environments';

interface ConfigurationFormProps {
  onConfigSaved: () => void;
}

export function ConfigurationForm({ onConfigSaved }: ConfigurationFormProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [migrationType, setMigrationType] = useState('');
  const [validationErrors, setValidationErrors] = useState({
    sourceTenantId: '',
    destTenantId: '',
    sourceExecutionId: '',
    destExecutionId: '',
    s3SourceJobId: '',
    s3DestJobId: '',
  });

  const [config, setConfig] = useState({
    source: {
      environment: '',
      tenantId: '',
    },
    destination: {
      environment: '',
      tenantId: '',
    },
    tables: {
      sourceJobId: '',
      destinationJobId: '',
    },
    s3: {
      accessKey: '',
      secretKey: '',
      region: 'us-east-1',
      sourceBucket: '',
      destinationBucket: '',
      sourceJobId: '',
      destinationJobId: '',
    },
  });

  const validateTenantId = (value: string): string => {
    if (!value) return '';
    const tenantIdRegex = /^\d{4}$/;
    if (!tenantIdRegex.test(value)) {
      return 'Tenant ID must be exactly 4 digits (e.g., 0001)';
    }
    return '';
  };

  const validateUUID = (value: string): string => {
    if (!value) return '';
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      return 'Must be a valid UUID format (e.g., b5709fd9-c69d-4942-8bc2-84688a1ccba3)';
    }
    return '';
  };

  const handleInputChange = (section: string, field: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: value,
      },
    }));

    // Clear and set validation errors
    let errorKey = '';
    let errorMessage = '';

    if (section === 'source' && field === 'tenantId') {
      errorKey = 'sourceTenantId';
      errorMessage = validateTenantId(value);
    } else if (section === 'destination' && field === 'tenantId') {
      errorKey = 'destTenantId';
      errorMessage = validateTenantId(value);
    } else if (section === 'tables' && field === 'sourceJobId') {
      errorKey = 'sourceExecutionId';
      errorMessage = validateUUID(value);
    } else if (section === 'tables' && field === 'destinationJobId') {
      errorKey = 'destExecutionId';
      errorMessage = validateUUID(value);
    } else if (section === 's3' && field === 'sourceJobId') {
      errorKey = 's3SourceJobId';
      errorMessage = validateUUID(value);
    } else if (section === 's3' && field === 'destinationJobId') {
      errorKey = 's3DestJobId';
      errorMessage = validateUUID(value);
    }

    if (errorKey) {
      setValidationErrors((prev) => ({
        ...prev,
        [errorKey]: errorMessage,
      }));
    }
  };

  const hasValidationErrors = (): boolean => {
    return Object.values(validationErrors).some((error) => error !== '');
  };

  const generateConnectionPreview = (environment: string, tenantId: string) => {
    if (!environment || !tenantId) return null;

    const envConfig = getEnvironmentConfig(environment);
    if (!envConfig) return null;

    const host = envConfig.host || 'localhost';
    const username = `${environment}${envConfig.userSuffix}`;

    return `postgres://${username}:PASSWORD_FROM_ENV@${host}:5432/kb${tenantId}?schema=public`;
  };

  const testConnection = async (type: 'source' | 'destination') => {
    setLoading(true);
    try {
      const response = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: config[type], type }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'Connection Successful',
          description: `${type} database connection established successfully.`,
        });
      } else {
        toast({
          title: 'Connection Failed',
          description: result.error,
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Connection Error',
        description: 'Failed to test database connection',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveConfiguration = async () => {
    if (hasValidationErrors()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix all validation errors before saving.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, migrationType }),
      });

      if (response.ok) {
        toast({
          title: 'Configuration Saved',
          description: 'Configuration saved successfully.',
        });
        onConfigSaved();
      } else {
        throw new Error('Failed to save configuration');
      }
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: 'Failed to save configuration',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            Migration Type
          </CardTitle>
          <CardDescription>Select the type of migration you want to perform</CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="migration-type">Migration Type</Label>
            <Select value={migrationType} onValueChange={setMigrationType}>
              <SelectTrigger>
                <SelectValue placeholder="Select migration type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kb">KB Migration</SelectItem>
                <SelectItem value="s3">S3 Migration</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {migrationType === 'kb' && (
        <>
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
                    onValueChange={(value) => handleInputChange('source', 'environment', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      {ENVIRONMENT_OPTIONS.map((env) => (
                        <SelectItem key={env.value} value={env.value}>
                          {env.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="source-tenant-id">Tenant ID</Label>
                  <Input
                    id="source-tenant-id"
                    value={config.source.tenantId}
                    onChange={(e) => handleInputChange('source', 'tenantId', e.target.value)}
                    placeholder="e.g., 0001"
                    className={validationErrors.sourceTenantId ? 'border-red-500' : ''}
                  />
                  {validationErrors.sourceTenantId && (
                    <p className="text-sm text-red-500 mt-1">{validationErrors.sourceTenantId}</p>
                  )}
                </div>
              </div>
              <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                <strong>Connection String Preview:</strong>
                <br />
                {generateConnectionPreview(config.source.environment, config.source.tenantId) ? (
                  <code className="text-xs">
                    {generateConnectionPreview(config.source.environment, config.source.tenantId)}
                  </code>
                ) : (
                  <span className="text-gray-400">Select environment and enter tenant ID to see connection string</span>
                )}
              </div>
              <Button
                onClick={() => testConnection('source')}
                disabled={
                  loading ||
                  !config.source.environment ||
                  !config.source.tenantId ||
                  validationErrors.sourceTenantId !== ''
                }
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
                    onValueChange={(value) => handleInputChange('destination', 'environment', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      {ENVIRONMENT_OPTIONS.map((env) => (
                        <SelectItem key={env.value} value={env.value}>
                          {env.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="dest-tenant-id">Tenant ID</Label>
                  <Input
                    id="dest-tenant-id"
                    value={config.destination.tenantId}
                    onChange={(e) => handleInputChange('destination', 'tenantId', e.target.value)}
                    placeholder="e.g., 0001"
                    className={validationErrors.destTenantId ? 'border-red-500' : ''}
                  />
                  {validationErrors.destTenantId && (
                    <p className="text-sm text-red-500 mt-1">{validationErrors.destTenantId}</p>
                  )}
                </div>
              </div>
              <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                <strong>Connection String Preview:</strong>
                <br />
                {generateConnectionPreview(config.destination.environment, config.destination.tenantId) ? (
                  <code className="text-xs">
                    {generateConnectionPreview(config.destination.environment, config.destination.tenantId)}
                  </code>
                ) : (
                  <span className="text-gray-400">Select environment and enter tenant ID to see connection string</span>
                )}
              </div>
              <Button
                onClick={() => testConnection('destination')}
                disabled={
                  loading ||
                  !config.destination.environment ||
                  !config.destination.tenantId ||
                  validationErrors.destTenantId !== ''
                }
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
                    value={config.tables?.sourceJobId || ''}
                    onChange={(e) => handleInputChange('tables', 'sourceJobId', e.target.value)}
                    placeholder="e.g., b5709fd9-c69d-4942-8bc2-84688a1ccba3"
                    className={validationErrors.sourceExecutionId ? 'border-red-500' : ''}
                  />
                  {validationErrors.sourceExecutionId && (
                    <p className="text-sm text-red-500 mt-1">{validationErrors.sourceExecutionId}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="destination-execution-id">Destination Execution ID</Label>
                  <Input
                    id="destination-execution-id"
                    value={config.tables?.destinationJobId || ''}
                    onChange={(e) => handleInputChange('tables', 'destinationJobId', e.target.value)}
                    placeholder="e.g., b5709fd9-c69d-4942-8bc2-84688a1ccba3"
                    className={validationErrors.destExecutionId ? 'border-red-500' : ''}
                  />
                  {validationErrors.destExecutionId && (
                    <p className="text-sm text-red-500 mt-1">{validationErrors.destExecutionId}</p>
                  )}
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
        </>
      )}

      {migrationType === 's3' && (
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
                  onChange={(e) => handleInputChange('s3', 'accessKey', e.target.value)}
                  placeholder="AKIA..."
                />
              </div>
              <div>
                <Label htmlFor="s3-secret-key">Secret Key</Label>
                <Input
                  id="s3-secret-key"
                  type="password"
                  value={config.s3.secretKey}
                  onChange={(e) => handleInputChange('s3', 'secretKey', e.target.value)}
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
                  onChange={(e) => handleInputChange('s3', 'region', e.target.value)}
                  placeholder="us-east-1"
                />
              </div>
              <div>
                <Label htmlFor="s3-source-bucket">Source Bucket</Label>
                <Input
                  id="s3-source-bucket"
                  value={config.s3.sourceBucket}
                  onChange={(e) => handleInputChange('s3', 'sourceBucket', e.target.value)}
                  placeholder="test-bucket"
                />
              </div>
              <div>
                <Label htmlFor="s3-dest-bucket">Destination Bucket</Label>
                <Input
                  id="s3-dest-bucket"
                  value={config.s3.destinationBucket}
                  onChange={(e) => handleInputChange('s3', 'destinationBucket', e.target.value)}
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
                  onChange={(e) => handleInputChange('s3', 'sourceJobId', e.target.value)}
                  placeholder="e.g., b5709fd9-c69d-4942-8bc2-84688a1ccba3"
                  className={validationErrors.s3SourceJobId ? 'border-red-500' : ''}
                />
                {validationErrors.s3SourceJobId && (
                  <p className="text-sm text-red-500 mt-1">{validationErrors.s3SourceJobId}</p>
                )}
              </div>
              <div>
                <Label htmlFor="s3-dest-job-id">Destination Job ID</Label>
                <Input
                  id="s3-dest-job-id"
                  value={config.s3.destinationJobId}
                  onChange={(e) => handleInputChange('s3', 'destinationJobId', e.target.value)}
                  placeholder="e.g., b5709fd9-c69d-4942-8bc2-84688a1ccba3"
                  className={validationErrors.s3DestJobId ? 'border-red-500' : ''}
                />
                {validationErrors.s3DestJobId && (
                  <p className="text-sm text-red-500 mt-1">{validationErrors.s3DestJobId}</p>
                )}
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
      )}

      <Separator />

      <div className="flex justify-end">
        <Button onClick={saveConfiguration} disabled={loading || !migrationType || hasValidationErrors()} size="lg">
          <Save className="w-4 h-4 mr-2" />
          Save Configuration
        </Button>
      </div>
    </div>
  );
}
