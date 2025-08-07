/* eslint-disable @typescript-eslint/no-unused-vars */
import Button from 'common/components/Button'
import Spinner from 'common/components/Spinner'
import {base_url} from 'common/constants'
import React, {useEffect, useState} from 'react'
import {Button as BootstrapButton, ProgressBar} from 'react-bootstrap'
import {useIntl} from 'react-intl'
import {useDispatch} from 'react-redux'
import {shallowEqual, useSelector} from 'react-redux'
import {toast} from 'react-toastify'
import {RootState, UserReducer} from 'setup'
import {
  confirmCsvImport,
  getCsvImportTableSchemas,
  uploadCsvImportFile,
} from 'setup/redux/Actions/CsvImport/csvImport'

import {KTCard, KTCardBody} from '_metronic/helpers'

import CsvColumnMapper from './CsvColumnMapper'
import CsvFileUploader from './CsvFileUploader'
import CsvImportReview from './CsvImportReview'

interface Mapping {
  [key: string]: string
}

interface TableMappings {
  [table: string]: Mapping
}

interface PreviewData {
  [key: string]: string
}

interface TableSchemas {
  [table: string]: string[]
}

interface MatchInfo {
  table: string
  dbColumn: string
  similarity: number
  matchType:
    | 'exact'
    | 'normalized'
    | 'synonym'
    | 'pattern'
    | 'token'
    | 'partial'
    | 'similarity'
    | 'manual'
    | 'ai'
  confidence: 'high' | 'medium' | 'low'
  reasoning?: string
}

interface FileType {
  type: 'csv' | 'spreadsheet'
  name: string
}

interface DataType {
  type:
    | 'student'
    | 'teacher'
    | 'parent'
    | 'subject'
    | 'class'
    | 'section'
    // | 'attendance'
    // | 'exam'
    // | 'fee'
    // | 'homework'
    // | 'user'
    // | 'all'
    | 'grade'
  name: string
}

const DATA_TYPE_TO_TABLE_KEY: {[key: string]: string} = {
  student: 'user_student',
  teacher: 'user_teacher',
  parent: 'user_parent',
  subject: 'subject',
  class: 'class',
  section: 'sections',
  // attendance: 'attendance',
  // exam: 'exam',
  // fee: 'fee',
  // homework: 'homework',
  // user: 'user',
  // all: '',
  grade: 'grade',
}

// Restricted tables for CSV import mapping (moved outside component to avoid re-renders)
const RESTRICTED_TABLES = [
  'timetable_preferences',
  'student_subject',
  'subject',
  'user_teacher',
  'user_student',
  'class_room',
  'class',
  'sections',
  'timetable_subcategories',
  'timetable_categories',
]

const CsvImporter = () => {
  const intl = useIntl()
  const dispatch = useDispatch()

  // Get authentication data from Redux
  const userReducer: UserReducer = useSelector<RootState>(
    ({userReducer}) => userReducer,
    shallowEqual
  ) as UserReducer
  const accessToken: string = userReducer.accessToken as string

  // Step management
  const [activeStep, setActiveStep] = useState(0)
  const [loading, setLoading] = useState(false)

  // Form data
  const [selectedFileType, setSelectedFileType] = useState<FileType | null>(null)
  const [selectedDataType, setSelectedDataType] = useState<DataType | null>(null)
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)

  // Processing data
  const [preview, setPreview] = useState<PreviewData[]>([])
  const [tableMappings, setTableMappings] = useState<TableMappings>({})
  const [schemas, setSchemas] = useState<TableSchemas>({})
  const [columnMatches, setColumnMatches] = useState<{[key: string]: MatchInfo}>({})
  const [unmappedColumns, setUnmappedColumns] = useState<string[]>([])
  const [csvColumns, setCsvColumns] = useState<string[]>([])
  const [columnMappings, setColumnMappings] = useState<{[csvColumn: string]: string}>({})

  // UI state
  const [spreadsheetTabs, setSpreadsheetTabs] = useState<string[]>([])
  const [selectedTab, setSelectedTab] = useState<string | null>(null)

  // Student subject assignment choice
  const [studentSubjectAssignment, setStudentSubjectAssignment] = useState<
    'auto' | 'manual' | null
  >(null)

  const steps = [
    intl.formatMessage({id: 'CSV_IMPORT.STEPS.SELECT_FILE_TYPE'}),
    intl.formatMessage({id: 'CSV_IMPORT.STEPS.SELECT_DATA_TYPE'}),
    intl.formatMessage({id: 'CSV_IMPORT.STEPS.UPLOAD_FILE'}),
    intl.formatMessage({id: 'CSV_IMPORT.STEPS.MAP_COLUMNS'}),
    intl.formatMessage({id: 'CSV_IMPORT.STEPS.REVIEW_IMPORT'}),
  ]

  // Fetch table schemas on component mount
  useEffect(() => {
    if (!accessToken) {
      console.warn('No access token available')
      return
    }

    dispatch(
      getCsvImportTableSchemas(
        (response: any) => {
          console.log('Schema response:', response)
          const responseData = response.result || response.data || response
          if (response.statusCode === 200 || response.status === 'true') {
            const allSchemas = responseData.schemas || responseData || {}

            // Filter schemas to only include restricted tables
            const filteredSchemas: TableSchemas = {}
            RESTRICTED_TABLES.forEach((tableName) => {
              if (allSchemas[tableName]) {
                filteredSchemas[tableName] = allSchemas[tableName]
              }
            })

            console.log('Filtered schemas to restricted tables:', {
              totalTables: Object.keys(allSchemas).length,
              restrictedTables: Object.keys(filteredSchemas).length,
              restrictedTableNames: Object.keys(filteredSchemas),
            })

            setSchemas(filteredSchemas)
          } else {
            toast.error(
              response.message || intl.formatMessage({id: 'CSV_IMPORT.ERROR.SCHEMA_LOAD_FAILED'})
            )
          }
        },
        (error: any) => {
          console.error('Error fetching schemas:', error)
          toast.error(intl.formatMessage({id: 'CSV_IMPORT.ERROR.SCHEMA_LOAD_FAILED'}))
        }
      )
    )
  }, [accessToken, dispatch, intl])

  const handleNext = () => {
    setActiveStep((prev) => prev + 1)
  }

  const handleBack = () => {
    setActiveStep((prev) => prev - 1)
  }

  const handleFileTypeSelect = (fileType: FileType) => {
    setSelectedFileType(fileType)
    handleNext()
  }

  const handleDataTypeSelect = (dataType: DataType) => {
    console.log('Selected data type:', dataType)
    try {
      setSelectedDataType(dataType)
      // if (dataType.type !== 'all') {
      const tableKey = DATA_TYPE_TO_TABLE_KEY[dataType.type]
      console.log('Setting table key:', tableKey)
      setSelectedTable(tableKey)
      // }
      console.log('About to call handleNext')
      handleNext()
      console.log('handleNext completed')
    } catch (error) {
      console.error('Error in handleDataTypeSelect:', error)
    }
  }

  const handleFileUpload = (selectedFile: File) => {
    console.log(
      'Starting file upload:',
      selectedFile.name,
      'Size:',
      selectedFile.size,
      'Type:',
      selectedFile.type
    )
    setFile(selectedFile)
    setLoading(true)

    const formData = new FormData()
    formData.append('file', selectedFile)

    // Add data type information for better backend processing
    if (selectedDataType) {
      formData.append('dataType', selectedDataType.type)
    }

    console.log('FormData created with file:', selectedFile.name)

    dispatch(
      uploadCsvImportFile(
        formData,
        (response: any) => {
          console.log('Upload response received:', response)

          // Backend uses responder format: response.result contains the actual data
          const responseData = response.result || response.data || response
          console.log('Response data:', responseData)

          if (response.statusCode === 200 || response.status === 'true') {
            const {preview, mappings, columnMatches, unmappedColumns, sheets} = responseData

            console.log('🔍 FULL Backend Response:', responseData)
            console.log('📊 Extracted data:', {
              previewCount: preview?.length,
              mappingsKeys: Object.keys(mappings || {}),
              matchesCount: Object.keys(columnMatches || {}).length,
              unmappedCount: unmappedColumns?.length,
              sheets,
            })
            console.log('🎯 Column Matches Detail:', columnMatches)

            if (selectedFileType?.type === 'spreadsheet' && sheets) {
              console.log('Setting spreadsheet tabs:', sheets)
              setSpreadsheetTabs(sheets)
              setLoading(false)
              return
            }

            setPreview(preview || [])
            setTableMappings(mappings || {})
            setColumnMatches(columnMatches || {})
            setUnmappedColumns(unmappedColumns || [])

            // Set the target table first
            let targetTable = null
            // if (selectedDataType && selectedDataType.type !== 'all') {
            if (selectedDataType) {
              targetTable = DATA_TYPE_TO_TABLE_KEY[selectedDataType.type]
              console.log('Setting target table from data type:', targetTable)
              setSelectedTable(targetTable)
            } else if (mappings && Object.keys(mappings).length > 0) {
              // If no specific data type, use first available mapping
              targetTable = Object.keys(mappings)[0]
              console.log('Setting target table from mappings:', targetTable)
              setSelectedTable(targetTable)
            }

            // Extract CSV columns from preview data
            if (preview && preview.length > 0) {
              const columns = Object.keys(preview[0])
              setCsvColumns(columns)

              console.log('Initializing column mappings...')
              console.log('CSV columns:', columns)
              console.log('Column matches from backend:', columnMatches)

              // Initialize column mappings with auto-matched values in table.column format
              // Enforce one-to-one mapping during initial setup
              const initialMappings: {[key: string]: string} = {}
              const usedDbColumns = new Set<string>()

              // Sort columns by match confidence (highest first) to prioritize better matches
              const sortedColumns = columns.sort((a, b) => {
                const matchA = columnMatches && columnMatches[a]
                const matchB = columnMatches && columnMatches[b]
                const confidenceA = matchA ? matchA.similarity : 0
                const confidenceB = matchB ? matchB.similarity : 0
                return confidenceB - confidenceA
              })

              sortedColumns.forEach((csvCol) => {
                const match = columnMatches && columnMatches[csvCol]
                console.log(`Processing ${csvCol}, match:`, match)

                // Build table.column format from backend response
                let dbColumnName = null
                if (match) {
                  const column =
                    match.dbColumn || match.column || match.databaseColumn || match.targetColumn
                  const table = match.table

                  if (column && table) {
                    dbColumnName = `${table}.${column}`
                  } else if (column) {
                    // Fallback: use selected table or default
                    const fallbackTable = selectedTable || 'unknown'
                    dbColumnName = `${fallbackTable}.${column}`
                  }
                }

                // Check if this database column is already used
                if (dbColumnName && !usedDbColumns.has(dbColumnName)) {
                  initialMappings[csvCol] = dbColumnName
                  usedDbColumns.add(dbColumnName)
                  console.log(`✅ Mapping ${csvCol} -> ${dbColumnName}`)
                } else if (dbColumnName && usedDbColumns.has(dbColumnName)) {
                  initialMappings[csvCol] = '' // Leave unmapped due to conflict
                  console.log(`❌ Column ${dbColumnName} already used, leaving ${csvCol} unmapped`)
                } else {
                  initialMappings[csvCol] = '' // Unmapped
                  console.log(`❌ No mapping for ${csvCol}`, match)
                }
              })

              console.log('Final initial mappings:', initialMappings)
              setColumnMappings(initialMappings)
            }

            setLoading(false)
            console.log('Proceeding to next step...')
            handleNext()
          } else {
            console.error('Upload failed with response:', response)
            toast.error(
              response.message || intl.formatMessage({id: 'CSV_IMPORT.ERROR.UPLOAD_FAILED'})
            )
            setLoading(false)
          }
        },
        (error: any) => {
          console.error('Error uploading file:', error)
          toast.error(intl.formatMessage({id: 'CSV_IMPORT.ERROR.UPLOAD_FAILED'}))
          setLoading(false)
        }
      )
    )
  }

  const handleTabSelect = (tab: string) => {
    setSelectedTab(tab)
    if (file) {
      // Re-upload with selected tab
      const formData = new FormData()
      formData.append('file', file)
      formData.append('sheet', tab)

      dispatch(
        uploadCsvImportFile(
          formData,
          (response: any) => {
            const responseData = response.result || response.data || response
            if (response.statusCode === 200 || response.status === 'true') {
              const {preview, mappings, columnMatches, unmappedColumns} = responseData
              setPreview(preview || [])
              setTableMappings(mappings || {})
              setColumnMatches(columnMatches || {})
              setUnmappedColumns(unmappedColumns || [])

              // Extract CSV columns from preview data
              if (preview && preview.length > 0) {
                const columns = Object.keys(preview[0])
                setCsvColumns(columns)

                console.log('Tab select - initializing column mappings...')
                console.log('CSV columns:', columns)
                console.log('Column matches from backend:', columnMatches)

                // Initialize column mappings with auto-matched values in table.column format
                // Enforce one-to-one mapping during initial setup
                const initialMappings: {[key: string]: string} = {}
                const usedDbColumns = new Set<string>()

                // Sort columns by match confidence (highest first) to prioritize better matches
                const sortedColumns = columns.sort((a, b) => {
                  const matchA = columnMatches && columnMatches[a]
                  const matchB = columnMatches && columnMatches[b]
                  const confidenceA = matchA ? matchA.similarity : 0
                  const confidenceB = matchB ? matchB.similarity : 0
                  return confidenceB - confidenceA
                })

                sortedColumns.forEach((csvCol) => {
                  const match = columnMatches && columnMatches[csvCol]
                  console.log(`Tab select - Processing ${csvCol}, match:`, match)

                  // Build table.column format from backend response
                  let dbColumnName = null
                  if (match) {
                    const column =
                      match.dbColumn || match.column || match.databaseColumn || match.targetColumn
                    const table = match.table

                    if (column && table) {
                      dbColumnName = `${table}.${column}`
                    } else if (column) {
                      // Fallback: use selected table or default
                      const fallbackTable = selectedTable || 'unknown'
                      dbColumnName = `${fallbackTable}.${column}`
                    }
                  }

                  // Check if this database column is already used
                  if (dbColumnName && !usedDbColumns.has(dbColumnName)) {
                    initialMappings[csvCol] = dbColumnName
                    usedDbColumns.add(dbColumnName)
                    console.log(`Tab select - ✅ Mapping ${csvCol} -> ${dbColumnName}`)
                  } else if (dbColumnName && usedDbColumns.has(dbColumnName)) {
                    initialMappings[csvCol] = '' // Leave unmapped due to conflict
                    console.log(
                      `Tab select - ❌ Column ${dbColumnName} already used, leaving ${csvCol} unmapped`
                    )
                  } else {
                    initialMappings[csvCol] = '' // Unmapped
                    console.log(`Tab select - ❌ No mapping for ${csvCol}`, match)
                  }
                })

                console.log('Tab select - Final initial mappings:', initialMappings)
                setColumnMappings(initialMappings)
              }

              setSpreadsheetTabs([])
              handleNext()
            } else {
              toast.error(
                response.message || intl.formatMessage({id: 'CSV_IMPORT.ERROR.PROCESSING_SHEET'})
              )
            }
          },
          () => {
            toast.error(intl.formatMessage({id: 'CSV_IMPORT.ERROR.PROCESSING_SHEET'}))
          }
        )
      )
    }
  }

  const handleImport = () => {
    if (!file) {
      toast.error(intl.formatMessage({id: 'CSV_IMPORT.ERROR.NO_FILE'}))
      return
    }

    setLoading(true)

    // Convert columnMappings to tableMappings format expected by backend
    // Handle both single-table and multi-table scenarios
    const finalTableMappings: TableMappings = {}

    Object.entries(columnMappings).forEach(([csvCol, dbCol]) => {
      if (dbCol && dbCol !== '') {
        // Parse the database column format to extract table and column
        let tableName: string
        let columnName: string

        if (dbCol.includes('.')) {
          const parts = dbCol.split('.')

          if (parts.length === 3 && parts[0] === parts[1]) {
            // Handle format: "table.table.column"
            tableName = parts[0]
            columnName = parts[2]
          } else if (parts.length === 2) {
            // Handle format: "table.column"
            tableName = parts[0]
            columnName = parts[1]
          } else {
            // Fallback for unexpected formats
            tableName = selectedTable || 'unknown'
            columnName = dbCol
          }
        } else {
          // No dot, assume it's just a column name
          tableName = selectedTable || 'unknown'
          columnName = dbCol
        }

        // Initialize table mapping if it doesn't exist
        if (!finalTableMappings[tableName]) {
          finalTableMappings[tableName] = {}
        }

        // Add the mapping
        finalTableMappings[tableName][csvCol] = columnName

        console.log(
          `📝 Processed mapping: ${csvCol} -> ${tableName}.${columnName} (from: ${dbCol})`
        )
      }
    })

    console.log('🎯 Final table mappings for backend:', finalTableMappings)

    const importData = {
      data: preview,
      tableMappings: finalTableMappings,
      columnMappings: columnMappings, // Send both for backward compatibility
      fileType: selectedFileType?.type || 'csv',
      dataType: selectedDataType?.type || 'all',
      targetTable: selectedTable,
      sheet: selectedTab,
      studentSubject: studentSubjectAssignment,
    }

    dispatch(
      confirmCsvImport(
        importData,
        (response: any) => {
          const responseData = response.result || response.data || response
          if (response.statusCode === 200 || response.status === 'true') {
            const totalImported = Object.values(responseData.imported || {}).reduce(
              (sum: number, count: any) => sum + (count || 0),
              0
            )
            const successMessage = intl.formatMessage(
              {id: 'CSV_IMPORT.SUCCESS.MESSAGE'},
              {
                count: totalImported,
                errors: responseData.errors
                  ? intl.formatMessage(
                      {id: 'CSV_IMPORT.SUCCESS.WITH_ERRORS'},
                      {errorCount: responseData.errors.length}
                    )
                  : '',
              }
            )
            toast.success(successMessage)

            // Reset form
            setActiveStep(0)
            setFile(null)
            setPreview([])
            setTableMappings({})
            setColumnMatches({})
            setUnmappedColumns([])
            setCsvColumns([])
            setColumnMappings({})
            setSpreadsheetTabs([])
            setSelectedTab(null)
            setSelectedFileType(null)
            setSelectedDataType(null)
            setSelectedTable(null)
            setStudentSubjectAssignment(null)
          } else {
            toast.error(
              response.message || intl.formatMessage({id: 'CSV_IMPORT.ERROR.IMPORT_FAILED'})
            )
          }
          setLoading(false)
        },
        (error: any) => {
          console.error('Error importing file:', error)
          toast.error(intl.formatMessage({id: 'CSV_IMPORT.ERROR.IMPORT_FAILED'}))
          setLoading(false)
        }
      )
    )
  }

  // Handle column mapping changes
  const handleColumnMappingChange = (csvColumn: string, dbColumn: string) => {
    setColumnMappings((prev) => ({
      ...prev,
      [csvColumn]: dbColumn,
    }))
  }

  // Handle subject assignment choice from modal
  const handleSubjectAssignmentChoice = (assignClassSubjects: boolean) => {
    setStudentSubjectAssignment(assignClassSubjects ? 'auto' : 'manual')
  }

  const renderStepContent = (step: number) => {
    console.log('Rendering step:', step)
    try {
      switch (step) {
        case 0:
        case 1:
        case 2:
          return (
            <CsvFileUploader
              activeStep={activeStep}
              selectedFileType={selectedFileType}
              selectedDataType={selectedDataType}
              spreadsheetTabs={spreadsheetTabs}
              loading={loading}
              onFileTypeSelect={handleFileTypeSelect}
              onDataTypeSelect={handleDataTypeSelect}
              onFileUpload={handleFileUpload}
              onTabSelect={handleTabSelect}
            />
          )

        case 3:
          return (
            <CsvColumnMapper
              csvColumns={csvColumns}
              columnMappings={columnMappings}
              columnMatches={columnMatches}
              schemas={schemas}
              selectedTable={selectedTable}
              tableMappings={tableMappings}
              onColumnMappingChange={handleColumnMappingChange}
              onSubjectAssignmentChoice={handleSubjectAssignmentChoice}
            />
          )

        case 4:
          return (
            <CsvImportReview
              file={file}
              selectedFileType={selectedFileType}
              selectedDataType={selectedDataType}
              preview={preview}
              tableMappings={tableMappings}
            />
          )

        default:
          console.log('Default case - unknown step:', step)
          return <div>Unknown step: {step}</div>
      }
    } catch (error: any) {
      console.error('Error in renderStepContent:', error)
      return (
        <div>
          Error rendering step {step}: {error.message || 'Unknown error'}
        </div>
      )
    }
  }

  return (
    <KTCard className='mb-5 mb-xl-7'>
      <KTCardBody className='pt-3 pb-0'>
        {loading && (
          <div
            className='position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-75'
            style={{zIndex: 999}}
          >
            <Spinner color='primary' />
          </div>
        )}

        <div className='row mb-5'>
          <div className='col-12'>
            <h3 className='card-title'>{intl.formatMessage({id: 'CSV_IMPORT.TITLE'})}</h3>
            <p className='text-muted'>{intl.formatMessage({id: 'CSV_IMPORT.DESCRIPTION'})}</p>
          </div>
        </div>

        {/* Step Progress */}
        <div className='row mb-5'>
          <div className='col-12'>
            <ProgressBar className='mb-3'>
              <ProgressBar now={((activeStep + 1) / steps.length) * 100} variant='primary' />
            </ProgressBar>
            <div className='d-flex justify-content-between'>
              {steps.map((step, index) => (
                <div
                  key={index}
                  className={`text-center ${index <= activeStep ? 'text-primary' : 'text-muted'}`}
                >
                  <div
                    className={`rounded-circle d-inline-flex align-items-center justify-content-center ${index <= activeStep ? 'bg-primary text-white' : 'bg-light'}`}
                    style={{width: '30px', height: '30px', fontSize: '14px'}}
                  >
                    {index + 1}
                  </div>
                  <div className='small mt-1'>{step}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className='row mb-5'>
          <div className='col-12'>{renderStepContent(activeStep)}</div>
        </div>

        {/* Navigation Buttons */}
        <div className='row mb-4'>
          <div className='col-12 d-flex justify-content-between'>
            <BootstrapButton
              variant='light-secondary'
              onClick={handleBack}
              disabled={activeStep === 0 || loading}
            >
              <i className='fas fa-arrow-left me-2'></i>
              {intl.formatMessage({id: 'GENERAL.BACK'})}
            </BootstrapButton>

            {activeStep === steps.length - 1 ? (
              <Button
                //variant="primary"
                onClick={handleImport}
                loading={loading}
                disabled={Object.keys(tableMappings).length === 0}
              >
                <i className='fas fa-upload me-2'></i>
                {intl.formatMessage({id: 'CSV_IMPORT.BUTTON.IMPORT_DATA'})}
              </Button>
            ) : (
              <BootstrapButton
                variant='light-primary'
                onClick={handleNext}
                disabled={
                  (activeStep === 0 && !selectedFileType) ||
                  (activeStep === 1 && !selectedDataType) ||
                  (activeStep === 2 && !file) ||
                  (activeStep === 3 &&
                    Object.values(columnMappings).filter((mapping) => mapping !== '').length ===
                      0) ||
                  loading
                }
              >
                {intl.formatMessage({id: 'GENERAL.NEXT'})}
                <i className='fas fa-arrow-right ms-2'></i>
              </BootstrapButton>
            )}
          </div>
        </div>
      </KTCardBody>
    </KTCard>
  )
}

export default CsvImporter
