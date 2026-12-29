
  // AI Assistant API
  async function sendMessage(e) {
    e.preventDefault()

    const question = chatInput.trim()

    if (!question || chatLoading) return

    setChatMessages(previous => [
      ...previous,
      { role: 'user', content: question }
    ])

    setChatInput('')
    setChatLoading(true)

    try {
      const response = await fetch(
        'https://studymate-ai-hrhr.onrender.com/api/chat',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: question
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to get response')
      }

      setChatMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: data.reply
        }
      ])

    } catch (error) {
      console.error('Chat error:', error)

      setChatMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: 'Unable to connect to the server. Please try again.'
        }
      ])
    } finally {
      setChatLoading(false)
    }
  }
