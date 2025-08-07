import React from 'react'
import {Button, Modal} from 'react-bootstrap'
import {useIntl} from 'react-intl'

interface StudentSubjectAssignmentModalProps {
  show: boolean
  onHide: () => void
  onConfirm: (assignClassSubjects: boolean) => void
  loading?: boolean
}

const StudentSubjectAssignmentModal: React.FC<StudentSubjectAssignmentModalProps> = ({
  show,
  onHide,
  onConfirm,
  loading = false,
}) => {
  const intl = useIntl()

  const handleAssignClassSubjects = () => {
    onConfirm(true)
  }

  const handleAssignSeparately = () => {
    onConfirm(false)
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop='static' keyboard={false} size='lg'>
      <Modal.Header closeButton={!loading}>
        <Modal.Title>
          <i className='fas fa-question-circle text-primary me-2'></i>
          {intl.formatMessage({id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.TITLE'})}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <div className='text-center mb-4'>
          <div className='symbol symbol-100px symbol-circle mx-auto mb-4'>
            <div className='symbol-label bg-light-primary'>
              <i className='fas fa-users fs-1 text-primary'></i>
            </div>
          </div>

          <h5 className='fw-bold text-gray-900 mb-3'>
            {intl.formatMessage({id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.QUESTION'})}
          </h5>

          <p className='text-muted fs-6 mb-4'>
            {intl.formatMessage({id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.DESCRIPTION'})}
          </p>
        </div>

        <div className='row g-4'>
          <div className='col-md-6'>
            <div className='card border border-primary'>
              <div className='card-body text-center p-4'>
                <div className='symbol symbol-50px symbol-circle mx-auto mb-3'>
                  <div className='symbol-label bg-light-primary'>
                    <i className='fas fa-layer-group text-primary'></i>
                  </div>
                </div>
                <h6 className='fw-bold text-primary mb-3'>
                  {intl.formatMessage({
                    id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.ASSIGN_CLASS_SUBJECTS',
                  })}
                </h6>
                <p className='text-muted small mb-4'>
                  {intl.formatMessage({
                    id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.ASSIGN_CLASS_SUBJECTS_DESC',
                  })}
                </p>
                <Button
                  variant='primary'
                  onClick={handleAssignClassSubjects}
                  disabled={loading}
                  className='w-100'
                >
                  {loading && (
                    <div className='spinner-border spinner-border-sm me-2' role='status'></div>
                  )}
                  <i className='fas fa-check me-2'></i>
                  {intl.formatMessage({id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.YES_ASSIGN'})}
                </Button>
              </div>
            </div>
          </div>

          <div className='col-md-6'>
            <div className='card border border-secondary'>
              <div className='card-body text-center p-4'>
                <div className='symbol symbol-50px symbol-circle mx-auto mb-3'>
                  <div className='symbol-label bg-light-secondary'>
                    <i className='fas fa-cog text-secondary'></i>
                  </div>
                </div>
                <h6 className='fw-bold text-secondary mb-3'>
                  {intl.formatMessage({
                    id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.ASSIGN_SEPARATELY',
                  })}
                </h6>
                <p className='text-muted small mb-4'>
                  {intl.formatMessage({
                    id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.ASSIGN_SEPARATELY_DESC',
                  })}
                </p>
                <Button
                  variant='outline-secondary'
                  onClick={handleAssignSeparately}
                  disabled={loading}
                  className='w-100'
                >
                  {loading && (
                    <div className='spinner-border spinner-border-sm me-2' role='status'></div>
                  )}
                  <i className='fas fa-times me-2'></i>
                  {intl.formatMessage({
                    id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.NO_ASSIGN_LATER',
                  })}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className='alert alert-info mt-4'>
          <div className='d-flex align-items-center'>
            <i className='fas fa-info-circle me-2'></i>
            <div className='flex-grow-1'>
              <strong>{intl.formatMessage({id: 'GENERAL.NOTE'})}:</strong>
              <span className='ms-1'>
                {intl.formatMessage({id: 'CSV_IMPORT.STUDENT_SUBJECT_ASSIGNMENT.NOTE'})}
              </span>
            </div>
          </div>
        </div>
      </Modal.Body>

      <Modal.Footer>
        <Button variant='light-secondary' onClick={onHide} disabled={loading}>
          {intl.formatMessage({id: 'GENERAL.CANCEL'})}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

export default StudentSubjectAssignmentModal
