import { assemble } from './export'
self.onmessage = async ({ data }) => {
  try {
    const result = await assemble(data, (done, total) => self.postMessage({ done, total }))
    self.postMessage(result, [result.bytes.buffer])
  } catch (e) {
    self.postMessage({
      error: /encrypt/i.test(e.message)
        ? 'This PDF is encrypted. Choose an unlocked copy.'
        : 'Could not export these pages. Try a smaller batch or a different PDF.',
    })
  }
}
