import {useIntl} from 'react-intl'
import {Navigate, Outlet, Route, Routes, useLocation} from 'react-router'

import {PageLink, PageTitle} from '_metronic/layout/core'

import CsvImporter from './components/CsvImporter'

const CsvImport = () => {
  const intl = useIntl()
  const location = useLocation()
  const {pathname} = location

  const Breadcrumbs: Array<PageLink> = [
    {
      title: intl.formatMessage({id: 'DATA_UPLOAD.CSV_IMPORT'}),
      path: '/institute/data-import/csv-import/upload',
      isSeparator: false,
      isActive: true,
    },
    {
      title: '',
      path: '',
      isSeparator: true,
      isActive: false,
    },
  ]

  return (
    <>
      <PageTitle description={pathname.split('/').pop()} breadcrumbs={Breadcrumbs}>
        {intl.formatMessage({id: 'DATA_UPLOAD.CSV_IMPORT'})}
      </PageTitle>
      <Outlet />
    </>
  )
}

const CsvImportPage = () => {
  return (
    <Routes>
      <Route element={<CsvImport />}>
        <Route path='upload' element={<CsvImporter />} />
      </Route>
      <Route path='*' element={<Navigate to='/error/404' />} />
    </Routes>
  )
}

export default CsvImportPage 