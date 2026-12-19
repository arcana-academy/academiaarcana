import { Honeybadger } from '@honeybadger-io/react'

import { HONEYBADGER_BREADCRUMBS, HONEYBADGER_FILTERS } from './honeybadger.privacy.cjs'

export const config = {
  apiKey: process.env.NEXT_PUBLIC_HONEYBADGER_API_KEY,
  environment: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV,
  revision: process.env.NEXT_PUBLIC_HONEYBADGER_REVISION,
  projectRoot: 'webpack://_N_E/./',
  filters: HONEYBADGER_FILTERS,
  breadcrumbsEnabled: HONEYBADGER_BREADCRUMBS,
  // debug: true,
  // reportData: true,
}

Honeybadger.configure(config)
Honeybadger.logger.debug('Honeybadger configured for browser')
