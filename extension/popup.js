async function capture(mode) {
  const status = document.getElementById('status')
  status.textContent = 'Capturing…'

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) {
    status.textContent = 'No active tab.'
    return
  }

  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    args: [mode],
    func: (captureMode) => {
      const selected = window.getSelection()?.toString()?.trim() || ''
      if (captureMode === 'selection' && selected) {
        return { title: document.title, text: selected, url: location.href }
      }
      const root =
        document.querySelector('article') ||
        document.querySelector('main') ||
        document.querySelector('[role="main"]') ||
        document.body
      const text = (root?.innerText || '').replace(/\n{3,}/g, '\n\n').trim()
      return { title: document.title, text, url: location.href }
    },
  })

  if (!result?.text) {
    status.textContent = 'No text found.'
    return
  }

  await chrome.storage.local.set({ bartCapture: result })

  // Also try to notify an open Bart tab via storage event bridge pattern:
  // Store a copy the web app can import after user clicks "Import extension capture"
  // by opening Bart and using the import button (reads from localStorage via bridge).
  const bartTabs = await chrome.tabs.query({ url: ['http://localhost:5173/*', 'http://127.0.0.1:5173/*'] })
  for (const bartTab of bartTabs) {
    if (!bartTab.id) continue
    await chrome.scripting.executeScript({
      target: { tabId: bartTab.id },
      args: [result],
      func: (payload) => {
        localStorage.setItem('bart.extension.capture', JSON.stringify(payload))
      },
    })
  }

  status.textContent = `Captured ${result.text.length} characters. Open Bart → Import extension capture.`
}

document.getElementById('captureSelection').addEventListener('click', () => {
  void capture('selection')
})
document.getElementById('capturePage').addEventListener('click', () => {
  void capture('page')
})
