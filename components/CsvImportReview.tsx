import React from 'react'
import {Alert, Table} from 'react-bootstrap'
import {useIntl} from 'react-intl'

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

interface PreviewData {
  [key: string]: string
}

interface TableMappings {
  [table: string]: {[key: string]: string}
}

interface CsvImportReviewProps {
  file: File | null
  selectedFileType: FileType | null
  selectedDataType: DataType | null
  preview: PreviewData[]
  tableMappings: TableMappings
}

const CsvImportReview: React.FC<CsvImportReviewProps> = ({
  file,
  selectedFileType,
  selectedDataType,
  preview,
  tableMappings,
}) => {
  const intl = useIntl()

  return (
    <div className='row'>
      <div className='col-12'>
        <h5 className='mb-4'>{intl.formatMessage({id: 'CSV_IMPORT.REVIEW.REVIEW_AND_IMPORT'})}</h5>

        <Alert variant='success' className='mb-4'>
          <h6>{intl.formatMessage({id: 'CSV_IMPORT.REVIEW.READY_TO_IMPORT'})}</h6>
          <ul className='mb-0'>
            <li>
              {intl.formatMessage({id: 'CSV_IMPORT.REVIEW.FILE_NAME'})}: {file?.name}
            </li>
            <li>
              {intl.formatMessage({id: 'CSV_IMPORT.REVIEW.FILE_TYPE'})}: {selectedFileType?.name}
            </li>
            <li>
              {intl.formatMessage({id: 'CSV_IMPORT.REVIEW.DATA_TYPE'})}: {selectedDataType?.name}
            </li>
            <li>
              {intl.formatMessage({id: 'CSV_IMPORT.REVIEW.RECORD_COUNT'})}: {preview.length}
            </li>
            <li>
              {intl.formatMessage({id: 'CSV_IMPORT.REVIEW.TABLE_COUNT'})}:{' '}
              {Object.keys(tableMappings).length}
            </li>
          </ul>
        </Alert>

        {preview.length > 0 && (
          <div className='table-responsive'>
            <h6>{intl.formatMessage({id: 'CSV_IMPORT.REVIEW.DATA_PREVIEW'})}</h6>
            <Table striped bordered hover size='sm'>
              <thead>
                <tr>
                  {Object.keys(preview[0])
                    .slice(0, 10)
                    .map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {preview.slice(0, 5).map((row, idx) => (
                  <tr key={idx}>
                    {Object.values(row)
                      .slice(0, 10)
                      .map((val, colIdx) => (
                        <td
                          key={colIdx}
                          style={{maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis'}}
                        >
                          {String(val)}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </Table>
            {preview.length > 5 && (
              <small className='text-muted'>
                {intl.formatMessage(
                  {id: 'CSV_IMPORT.REVIEW.MORE_ROWS'},
                  {count: preview.length - 5}
                )}
              </small>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default CsvImportReview
