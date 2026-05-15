// src/utils/retry.js
export const retryRequest = async (fn, retries = 3, delay = 1000) => {
  try {
    return await fn()
  } catch (error) {
    // Check if it's a rate limit error (429)
    if (error.response?.status === 429 && retries > 0) {
      console.log(`Rate limited. Retrying in ${delay}ms... (${retries} retries left)`)
      await new Promise(resolve => setTimeout(resolve, delay))
      return retryRequest(fn, retries - 1, delay * 2)
    }
    throw error
  }
}