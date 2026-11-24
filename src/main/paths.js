import { app } from 'electron'
import { join } from 'path'
import { mkdirSync } from 'fs'

// Where the shop's data lives. Updates replace the program folder only, never this one.
// NEVER change this name: a different name would make every client start with empty data.
const DATA_FOLDER = 'GoldSilverArchive'

if (app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', join(app.getPath('appData'), DATA_FOLDER))
}

export const DATA_DIR = app.getPath('userData')

// The folder does not exist yet on a brand new computer
mkdirSync(DATA_DIR, { recursive: true })
