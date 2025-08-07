import React, {useEffect, useState} from 'react'
import {Alert, Badge, Table} from 'react-bootstrap'
import {useIntl} from 'react-intl'
import {useDispatch} from 'react-redux'
import {getCsvImportSchema} from 'setup/redux/Actions/CsvImport/csvImport'

import StudentSubjectAssignmentModal from './StudentSubjectAssignmentModal'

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

interface TableSchemas {
  [table: string]: string[]
}

interface TableMappings {
  [table: string]: {[key: string]: string}
}

interface CsvColumnMapperProps {
  csvColumns: string[]
  columnMappings: {[csvColumn: string]: string}
  columnMatches: {[key: string]: MatchInfo}
  schemas: TableSchemas
  selectedTable: string | null
  tableMappings: TableMappings
  onColumnMappingChange: (csvColumn: string, dbColumn: string) => void
  onSubjectAssignmentChoice?: (assignClassSubjects: boolean) => void
}

// Restricted tables for CSV import mapping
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

const TABLE_KEY_TO_LABEL: {[key: string]: string} = {
  user_student: 'Student',
  user_teacher: 'Teacher',
  user_parent: 'Parent',
  subject: 'Subject',
  class: 'Class',
  sections: 'Sections',
  attendance: 'Attendance',
  exam: 'Exam',
  fee: 'Fee',
  homework: 'Homework',
  user: 'User',
}

const CsvColumnMapper: React.FC<CsvColumnMapperProps> = ({
  csvColumns,
  columnMappings,
  columnMatches,
  schemas,
  selectedTable,
  onColumnMappingChange,
  onSubjectAssignmentChoice,
}) => {
  const intl = useIntl()
  const dispatch = useDispatch()
  const [showSubjectAssignmentModal, setShowSubjectAssignmentModal] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [apiSchemaColumns, setApiSchemaColumns] = useState<string[]>([])

  // Show modal when component mounts and selected table is for student data
  useEffect(() => {
    if (selectedTable === 'user_student' && csvColumns.length > 0) {
      setShowSubjectAssignmentModal(true)
    }
  }, [selectedTable, csvColumns])

  // Fetch CSV import schema from API
  useEffect(() => {
    const handleSuccess = (response: any) => {
      if (response && response.result && Array.isArray(response.result)) {
        // Store the API schema columns which will be added to dropdown options
        // Format: ["user_student.user_student.firstName", "user_teacher.user_teacher.lastName", etc.]
        setApiSchemaColumns(response.result)
      } else {
        console.warn('⚠️ API response format unexpected:', response)
      }
    }

    const handleFailure = (error: any) => {
      console.error('Failed to fetch CSV import schema:', error)
    }

    // Call getCsvImportSchema API to get available database columns
    dispatch(getCsvImportSchema(handleSuccess, handleFailure) as any)
  }, [dispatch])

  const handleSubjectAssignmentChoice = (assignClassSubjects: boolean) => {
    setModalLoading(true)

    // Call the parent callback if provided
    if (onSubjectAssignmentChoice) {
      onSubjectAssignmentChoice(assignClassSubjects)
    }

    // Close modal
    setTimeout(() => {
      setModalLoading(false)
      setShowSubjectAssignmentModal(false)
    }, 500)
  }

  const getMatchColor = (match: MatchInfo) => {
    switch (match.confidence) {
      case 'high':
        return 'success'
      case 'medium':
        return 'warning'
      case 'low':
        return 'danger'
      default:
        return 'secondary'
    }
  }

  // Get available database columns for the selected table
  const getAvailableDbColumns = (currentCsvColumn?: string) => {
    const availableColumns: {value: string; label: string; table: string}[] = []

    if (!selectedTable || !schemas[selectedTable]) {
      // If no specific table selected, return all columns from all tables with table names
      Object.entries(schemas).forEach(([tableName, tableColumns]) => {
        if (Array.isArray(tableColumns)) {
          tableColumns.forEach((column) => {
            availableColumns.push({
              value: `${tableName}.${column}`,
              label: `${tableName}.${column}`,
              table: tableName,
            })
          })
        }
      })
    } else {
      // For specific table, show columns with table name
      const tableColumns = schemas[selectedTable] || []
      tableColumns.forEach((column) => {
        availableColumns.push({
          value: `${selectedTable}.${column}`,
          label: `${selectedTable}.${column}`,
          table: selectedTable,
        })
      })
    }

    // Add API schema columns to the available options
    apiSchemaColumns.forEach((schemaColumn) => {
      // schemaColumn format is like: "user_student.user_student.firstName"
      const parts = schemaColumn.split('.')
      if (parts.length >= 2) {
        const tableName = parts[0]

        // Add all API schema columns regardless of selected table for now
        // This ensures users can see all available options
        const existingColumn = availableColumns.find((col) => col.value === schemaColumn)
        if (!existingColumn) {
          availableColumns.push({
            value: schemaColumn,
            label: schemaColumn,
            table: tableName,
          })
        }
      }
    })

    // Get currently used columns (excluding the current CSV column being edited)
    const usedColumns = new Set(
      Object.entries(columnMappings)
        .filter(([csvCol, dbCol]) => csvCol !== currentCsvColumn && dbCol && dbCol !== '')
        .map(([, dbCol]) => dbCol)
    )

    // Filter out already used columns to enforce one-to-one mapping
    const filteredColumns = availableColumns.filter((col) => !usedColumns.has(col.value))

    // Add any currently mapped column for this specific CSV column
    const currentMapping = currentCsvColumn ? columnMappings[currentCsvColumn] : null
    if (
      currentMapping &&
      currentMapping !== '' &&
      !filteredColumns.find((col) => col.value === currentMapping)
    ) {
      // Try to determine the table for the current mapping
      let mappingTable = selectedTable || 'unknown'
      if (currentMapping.includes('.')) {
        mappingTable = currentMapping.split('.')[0]
      }

      filteredColumns.push({
        value: currentMapping,
        label: currentMapping.includes('.') ? currentMapping : `${mappingTable}.${currentMapping}`,
        table: mappingTable,
      })
    }

    // Sort by table name, then column name
    const sortedColumns = filteredColumns.sort((a, b) => {
      if (a.table !== b.table) {
        return a.table.localeCompare(b.table)
      }
      return a.label.localeCompare(b.label)
    })

    return sortedColumns
  }

  if (csvColumns.length === 0) {
    return (
      <Alert variant='warning'>
        <i className='fas fa-exclamation-triangle me-2'></i>
        {intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.NO_MAPPINGS'})}
      </Alert>
    )
  }

  return (
    <>
      <StudentSubjectAssignmentModal
        show={showSubjectAssignmentModal}
        onHide={() => setShowSubjectAssignmentModal(false)}
        onConfirm={handleSubjectAssignmentChoice}
        loading={modalLoading}
      />

      <div className='row'>
        <div className='col-12'>
          <h5 className='mb-4'>{intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.TITLE'})}</h5>

          <Alert variant='info' className='mb-4'>
            <i className='fas fa-info-circle me-2'></i>
            {intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.TARGET_TABLE'})}:{' '}
            <strong>
              {selectedTable ? TABLE_KEY_TO_LABEL[selectedTable] || selectedTable : 'undefined'}
            </strong>
            <div className='small text-muted mt-2'>
              <strong>
                {intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.AVAILABLE_TABLES'})}:
              </strong>{' '}
              {RESTRICTED_TABLES.join(', ')}
            </div>
            {!selectedTable && (
              <div className='small text-muted mt-1'>Debug: selectedTable={selectedTable}</div>
            )}
          </Alert>

          <div className='table-responsive'>
            <Table striped bordered hover>
              <thead>
                <tr>
                  <th style={{width: '30%'}}>
                    {intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.CSV_COLUMN'})}
                  </th>
                  <th style={{width: '40%'}}>
                    {intl.formatMessage({id: 'CSV_IMPORT.COLUMN_MAPPING.DATABASE_COLUMN'})}
                  </th>
                  <th style={{width: '20%'}}>Match Confidence</th>
                  <th style={{width: '10%'}}>Status</th>
                </tr>
              </thead>
              <tbody>
                {csvColumns.map((csvCol) => {
                  const match = columnMatches[csvCol]
                  const currentMapping = columnMappings[csvCol]
                  const isMapped = currentMapping && currentMapping !== ''
                  const availableDbColumns = getAvailableDbColumns(csvCol)

                  return (
                    <tr key={csvCol}>
                      <td className='fw-bold'>{csvCol}</td>
                      <td>
                        <select
                          className='form-select form-select-sm'
                          value={currentMapping || ''}
                          onChange={(e) => onColumnMappingChange(csvCol, e.target.value)}
                        >
                          <option value=''>
                            {intl.formatMessage({
                              id: 'CSV_IMPORT.COLUMN_MAPPING.SELECT_DATABASE_COLUMN',
                            })}
                          </option>
                          {availableDbColumns.map((dbCol) => (
                            <option key={dbCol.value} value={dbCol.value}>
                              {dbCol.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {match && (
                          <Badge bg={getMatchColor(match)}>
                            {Math.round(match.similarity * 100)}% ({match.matchType})
                          </Badge>
                        )}
                      </td>
                      <td>
                        {isMapped ? (
                          <Badge bg='success'>
                            <i className='fas fa-check'></i> Mapped
                          </Badge>
                        ) : (
                          <Badge bg='warning' text='dark'>
                            <i className='fas fa-exclamation'></i> Unmapped
                          </Badge>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>

          <div className='row mt-4'>
            <div className='col-md-4'>
              <div className='card border-success'>
                <div className='card-body text-center py-3'>
                  <h5 className='card-title text-success mb-1'>
                    {Object.values(columnMappings).filter((mapping) => mapping !== '').length}
                  </h5>
                  <p className='card-text small mb-0'>Mapped Columns</p>
                </div>
              </div>
            </div>
            <div className='col-md-4'>
              <div className='card border-warning'>
                <div className='card-body text-center py-3'>
                  <h5 className='card-title text-warning mb-1'>
                    {Object.values(columnMappings).filter((mapping) => mapping === '').length}
                  </h5>
                  <p className='card-text small mb-0'>Unmapped Columns</p>
                </div>
              </div>
            </div>
            <div className='col-md-4'>
              <div className='card border-primary'>
                <div className='card-body text-center py-3'>
                  <h5 className='card-title text-primary mb-1'>{csvColumns.length}</h5>
                  <p className='card-text small mb-0'>Total Columns</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default CsvColumnMapper
