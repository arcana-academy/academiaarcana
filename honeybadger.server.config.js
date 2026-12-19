import Honeybadger from '@honeybadger-io/js'

import { HONEYBADGER_BREADCRUMBS, HONEYBADGER_FILTERS } from './honeybadger.privacy.cjs'

const projectRoot = process.cwd()
const assetsUrl = process.env.NEXT_PUBLIC_HONEYBADGER_ASSETS_URL

export const config = {
  apiKey: process.env.NEXT_PUBLIC_HONEYBADGER_API_KEY,
  environment: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV,
  revision:
    process.env.NEXT_PUBLIC_HONEYBADGER_REVISION || process.env.RENDER_GIT_COMMIT,
  projectRoot: 'webpack:///./',
  filters: HONEYBADGER_FILTERS,
  breadcrumbsEnabled: HONEYBADGER_BREADCRUMBS,
  // debug: true,
  // reportData: true,
}

Honeybadger
  .configure(config)
  .beforeNotify((notice) => {
    if (!notice || !assetsUrl) {
      return
    }

    notice.backtrace.forEach((line) => {
      if (line.file) {
        line.file = line.file.replace(`${projectRoot}/.next/server`, `${assetsUrl}/..`)
      }
      return line
    })
  })
Honeybadger.logger.debug('Honeybadger configured for server')
