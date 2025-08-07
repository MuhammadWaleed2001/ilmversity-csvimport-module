import {Form, Formik} from 'formik'
import React from 'react'
import {Alert} from 'react-bootstrap'
import {useIntl} from 'react-intl'
import * as Yup from 'yup'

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

interface CsvFileUploaderProps {
  activeStep: number
  selectedFileType: FileType | null
  selectedDataType: DataType | null
  spreadsheetTabs: string[]
  loading: boolean
  onFileTypeSelect: (fileType: FileType) => void
  onDataTypeSelect: (dataType: DataType) => void
  onFileUpload: (file: File) => void
  onTabSelect: (tab: string) => void
}

const CsvFileUploader: React.FC<CsvFileUploaderProps> = ({
  activeStep,
  selectedFileType,
  spreadsheetTabs,
  onFileTypeSelect,
  onDataTypeSelect,
  onFileUpload,
  onTabSelect,
}) => {
  const intl = useIntl()

  const FILE_TYPES: FileType[] = [
    {type: 'csv', name: intl.formatMessage({id: 'CSV_IMPORT.FILE_TYPE.CSV'})},
    {type: 'spreadsheet', name: intl.formatMessage({id: 'CSV_IMPORT.FILE_TYPE.SPREADSHEET'})},
  ]

  const DATA_TYPES: DataType[] = [
    {type: 'student', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.STUDENT'})},
    {type: 'teacher', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.TEACHER'})},
    {type: 'parent', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.PARENT'})},
    {type: 'subject', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.SUBJECT'})},
    {type: 'class', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.CLASS'})},
    {type: 'section', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.SECTION'})},
    // {type: 'attendance', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.ATTENDANCE'})},
    // {type: 'exam', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.EXAM'})},
    // {type: 'fee', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.FEE'})},
    // {type: 'homework', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.HOMEWORK'})},
    // {type: 'user', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.USER'})},
    //{type: 'all', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.ALL'})},
    {type: 'grade', name: intl.formatMessage({id: 'CSV_IMPORT.DATA_TYPE.GRADE'})},
  ]

  // Function to get appropriate icon for each data type
  const getDataTypeIcon = (dataType: string): string => {
    switch (dataType) {
      case 'student':
        return 'fa-user-graduate' // Student with graduation cap
      case 'teacher':
        return 'fa-chalkboard-teacher' // Teacher at chalkboard
      case 'parent':
        return 'fa-users' // Multiple users for parents/family
      case 'subject':
        return 'fa-book' // Book for subjects
      case 'class':
        return 'fa-school' // School building for classes
      case 'section':
        return 'fa-layer-group' // Layered sections
      case 'grade':
        return 'fa-medal' // Medal for grades/achievements
      default:
        return 'fa-database' // Default database icon
    }
  }
  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <div className='row'>
            <div className='col-12'>
              <h5 className='mb-4'>
                {intl.formatMessage({id: 'CSV_IMPORT.STEPS.SELECT_FILE_TYPE'})}
              </h5>
              <div className='row'>
                {FILE_TYPES.map((fileType) => (
                  <div key={fileType.type} className='col-md-6 mb-3'>
                    <div
                      className='card cursor-pointer border-hover-primary'
                      onClick={() => onFileTypeSelect(fileType)}
                      style={{cursor: 'pointer'}}
                    >
                      <div className='card-body text-center py-5'>
                        <i
                          className={`fas ${fileType.type === 'csv' ? 'fa-file-csv' : 'fa-file-excel'} fa-3x text-primary mb-3`}
                        ></i>
                        <h6>{fileType.name}</h6>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

      case 1:
        return (
          <div className='row'>
            <div className='col-12'>
              <h5 className='mb-4'>
                {intl.formatMessage({id: 'CSV_IMPORT.STEPS.SELECT_DATA_TYPE'})}
              </h5>
              <div className='row'>
                {DATA_TYPES.map((dataType) => (
                  <div key={dataType.type} className='col-md-4 mb-3'>
                    <div
                      className='card cursor-pointer border-hover-primary'
                      onClick={() => onDataTypeSelect(dataType)}
                      style={{cursor: 'pointer'}}
                    >
                      <div className='card-body text-center py-4'>
                        <i
                          className={`fas ${getDataTypeIcon(dataType.type)} fa-2x text-primary mb-2`}
                        ></i>
                        <h6 className='card-title'>{dataType.name}</h6>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

      case 2:
        if (spreadsheetTabs.length > 0) {
          return (
            <div className='row'>
              <div className='col-12'>
                <h5 className='mb-4'>
                  {intl.formatMessage({id: 'CSV_IMPORT.SPREADSHEET.SELECT_SHEET'})}
                </h5>
                <div className='list-group'>
                  {spreadsheetTabs.map((tab) => (
                    <button
                      key={tab}
                      className='list-group-item list-group-item-action'
                      onClick={() => onTabSelect(tab)}
                    >
                      <i className='fas fa-table me-2'></i>
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )
        }

        return (
          <Formik
            enableReinitialize
            initialValues={{
              file: null,
            }}
            validationSchema={Yup.object().shape({
              file: Yup.mixed().required(
                intl.formatMessage({id: 'CSV_IMPORT.VALIDATION.FILE_REQUIRED'})
              ),
            })}
            onSubmit={(values) => {
              if (values.file) {
                onFileUpload(values.file as File)
              }
            }}
          >
            {(formik) => (
              <Form>
                <div className='row'>
                  <div className='col-12'>
                    <h5 className='mb-4'>
                      {intl.formatMessage({id: 'CSV_IMPORT.STEPS.UPLOAD_FILE'})}
                    </h5>

                    <div className='mb-3'>
                      <label className='form-label'>
                        {intl.formatMessage(
                          {id: 'CSV_IMPORT.UPLOAD.SELECT_FILE'},
                          {fileType: selectedFileType?.name}
                        )}
                        <span className='text-danger'>*</span>
                      </label>
                      <input
                        type='file'
                        className='form-control'
                        accept={selectedFileType?.type === 'csv' ? '.csv' : '.xlsx,.xls,.ods'}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                          const file = event.target.files?.[0]
                          if (file) {
                            formik.setFieldValue('file', file)
                            onFileUpload(file)
                          }
                        }}
                      />
                    </div>

                    <Alert variant='info' className='mt-3'>
                      <i className='fas fa-info-circle me-2'></i>
                      {intl.formatMessage({id: 'CSV_IMPORT.UPLOAD.INFO_MESSAGE'})}
                    </Alert>
                  </div>
                </div>
              </Form>
            )}
          </Formik>
        )

      default:
        return null
    }
  }

  return renderStepContent()
}

export default CsvFileUploader
