// Runs on the Bart web app origin so a capture written to chrome.storage can be
// mirrored if the page polls — kept minimal for local-dev wiring.
chrome.storage?.onChanged?.addListener((changes, area) => {
  if (area !== 'local' || !changes.bartCapture) return
  const value = changes.bartCapture.newValue
  if (!value) return
  try {
    localStorage.setItem('bart.extension.capture', JSON.stringify(value))
  } catch {
    // ignore
  }
})
