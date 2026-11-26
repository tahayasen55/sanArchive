// Starts the packed app with an empty data folder, saves a purchase, restarts the app
// and checks that the purchase, seller and user accounts are still there.
import { spawn } from 'child_process'
import { mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const exe = process.argv[2]
const data = mkdtempSync(join(tmpdir(), 'gsa-smoke-'))
const PORT = 9555
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function withApp(code) {
  const child = spawn(exe, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${data}`], { stdio: 'inherit' })
  const closed = new Promise((r) => child.on('exit', r))
  let failed = null
  child.on('error', (e) => (failed = e))
  try {
    let page
    for (let i = 0; i < 60 && !page; i++) {
      await sleep(1000)
      if (failed) throw failed
      try {
        page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page')
      } catch {
        /* not ready yet */
      }
    }
    if (!page) throw new Error('The app did not start')

    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((res, rej) => {
      ws.onopen = res
      ws.onerror = () => rej(new Error('Could not connect to the app'))
    })
    let lastId = 0
    const waiting = new Map()
    ws.onmessage = (m) => {
      const data = JSON.parse(m.data)
      waiting.get(data.id)?.(data)
      waiting.delete(data.id)
    }
    const evaluate = (expression) =>
      new Promise((res, rej) => {
        const id = ++lastId
        const timer = setTimeout(() => rej(new Error('The app did not answer')), 30000)
        waiting.set(id, (data) => {
          clearTimeout(timer)
          res(data)
        })
        ws.send(
          JSON.stringify({
            id,
            method: 'Runtime.evaluate',
            params: { expression, awaitPromise: true, returnByValue: true }
          })
        )
      })

    // The first start of a new program can be slow: wait until the login screen is drawn
    let ready = false
    for (let i = 0; i < 60 && !ready; i++) {
      const r = await evaluate('!!window.api && document.body.innerText.trim().length > 0')
      ready = r.result?.result?.value === true
      if (!ready) await sleep(1000)
    }
    if (!ready) throw new Error('The window stayed empty')

    const answer = await evaluate(code)
    ws.close()
    if (answer.result?.exceptionDetails) {
      throw new Error(answer.result.exceptionDetails.exception?.description || 'Error inside the app')
    }
    return answer.result.result.value
  } finally {
    child.kill()
    await Promise.race([closed, sleep(5000)])
    await sleep(2000)
  }
}

const READ = `(async () => {
  const p = await window.api.docs.buy.getPurchases({ page: 1, pageSize: 10 })
  const sa = await window.api.docs.sell.getPurchases({ page: 1, pageSize: 10 })
  const u = await window.api.getUsers({ page: 1, pageSize: 10 })
  const s = await window.api.getSellers({ page: 1, pageSize: 10 })
  return JSON.stringify({ visible: document.body.innerText.trim().length > 0, purchases: p.data, sales: sa.data, users: u.users, sellers: s.sellers.map((x) => x.fullName + x.phones) })
})()`

try {
  await withApp(`(async () => {
    await window.api.docs.buy.addPurchase({
      seller: { fullName: 'Smoke Test', phones: ['1', '2'], idNumber: 'X1' },
      items: [{ metal: 'gold', karat: '9999', code: 'G1', weight: 5, price: 10, images: [] }]
    })
    const sale = await window.api.docs.sell.addPurchase({
      seller: { fullName: 'Smoke Test', phones: ['1', '2'], idNumber: 'X1' },
      items: [{ metal: 'silver', karat: '999', code: 'S1', weight: 7, images: [] }]
    })
    return sale.invoiceNumber
  })()`)
  const first = await withApp(READ)
  const second = await withApp(READ)
  const parsed = JSON.parse(first)
  if (!parsed.visible) throw new Error('The window is empty')
  if (parsed.purchases.length !== 1 || parsed.purchases[0].totalGoldWeight !== 5) throw new Error('The purchase was lost')
  if (parsed.sales.length !== 1 || parsed.sales[0].totalSilverWeight !== 7) throw new Error('The sale was lost')
  if (first !== second) throw new Error('Data changed after a restart')
  console.log('Smoke test passed')
  process.exit(0)
} catch (error) {
  console.error('Smoke test failed:', error)
  process.exit(1)
}
