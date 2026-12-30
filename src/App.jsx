
import { useState, useEffect } from 'react'
import './App.css'
import { supabase } from './lib/supabase'

function App() {
  const [session, setSession] = useState(null)
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(false)
  const [isLogin, setIsLogin] = useState(true)
  const [message, setMessage] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [activePage, setActivePage] = useState('Dashboard')
  // Quiz States
  const [quizStarted, setQuizStarted] = useState(false)
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizScore, setQuizScore] = useState(0)
  const [quizAttempts, setQuizAttempts] = useState(0)
  const [bestQuizScore, setBestQuizScore] = useState(0)
  const quizQuestions = [
    {
      question: "What does HTML stand for?",
      options: [
        "Hyper Text Markup Language",
        "High Text Machine Language",
        "Hyper Tool Multi Language",
        "Home Text Markup Language"
      ],
      answer: 0
    },
    {
      question: "Which tag is used to create a hyperlink?",
      options: ["<p>", "<h1>", "<a>", "<div>"],
      answer: 2
    },
    {
      question: "Which tag is used to insert an image?",
      options: ["<img>", "<image>", "<pic>", "<src>"],
      answer: 0
    },
    {
      question: "Which tag creates a line break?",
      options: ["<hr>", "<br>", "<break>", "<lb>"],
      answer: 1
    },
    {
      question: "Which tag is used for the largest heading?",
      options: ["<h6>", "<head>", "<h1>", "<heading>"],
      answer: 2
    }
  ]  // Submit Quiz
  const submitQuiz = async () => {
  let score = 0

  quizQuestions.forEach((question, index) => {
    if (Number(quizAnswers[index]) === question.answer) {
      score++
    }
  })

  const { error } = await supabase
    .from('quiz_results')
    .insert({
      user_id: session.user.id,
      score: score,
      total_questions: quizQuestions.length
    })

  if (error) {
    alert(error.message)
    return
  }

  setQuizScore(score)
  setQuizAttempts(prev => prev + 1)
  setBestQuizScore(prev => Math.max(prev, score))
  setQuizSubmitted(true)
}

  // Reset Quiz
  const resetQuiz = () => {
    setQuizStarted(false)
    setQuizSubmitted(false)
    setQuizAnswers({})
    setQuizScore(0)
  }// Subjects
  const [subjects, setSubjects] = useState([])
  const [newSubject, setNewSubject] = useState('')
  const [subjectLoading, setSubjectLoading] = useState(false)
  const [subjectMessage, setSubjectMessage] = useState('')

  // Study Planner
  const [plans, setPlans] = useState([])
  const [planTitle, setPlanTitle] = useState('')
  const [planDescription, setPlanDescription] = useState('')
  const [planSubject, setPlanSubject] = useState('')
  const [planDate, setPlanDate] = useState(
    new Date().toLocaleDateString('en-CA')
  )
  const [planDuration, setPlanDuration] = useState('60')
  const [planMessage, setPlanMessage] = useState('')
  const [planLoading, setPlanLoading] = useState(false)

  // AI Assistant
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! Welcome to StudyMate AI. Ask me anything about your studies!'
    }
  ])
  const [chatLoading, setChatLoading] = useState(false)

  // Authentication
  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(error.message)
      setSession(data?.session ?? null)
      setChecking(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  // Load database information
  useEffect(() => {
    if (session) {
      loadSubjects()
      loadPlans()
    } else {
      setSubjects([])
      setPlans([])
    }
  }, [session])

  async function loadSubjects() {
    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setSubjectMessage(error.message)
    } else {
      setSubjects(data || [])
    }
  }

  async function loadPlans() {
    setPlanLoading(true)

    const { data, error } = await supabase
      .from('study_plans')
      .select('*')
      .order('scheduled_date', { ascending: true })

    if (error) {
      setPlanMessage(error.message)
    } else {
      setPlans(data || [])
    }

    setPlanLoading(false)
  }

  // Add subject
  async function addSubject(e) {
    e.preventDefault()

    if (!newSubject.trim()) return

    setSubjectLoading(true)
    setSubjectMessage('')

    const { data, error } = await supabase
      .from('subjects')
      .insert({
        name: newSubject.trim(),
        user_id: session.user.id,
      })
      .select()
      .single()

    if (error) {
      setSubjectMessage(error.message)
    } else {
      setSubjects(previous => [data, ...previous])
      setNewSubject('')
      setSubjectMessage('Subject added successfully!')
    }

    setSubjectLoading(false)
  }

  // Delete subject
  async function deleteSubject(id) {
    const { error } = await supabase
      .from('subjects')
      .delete()
      .eq('id', id)

    if (error) {
      setSubjectMessage(error.message)
    } else {
      setSubjects(previous =>
        previous.filter(subject => subject.id !== id)
      )
      setSubjectMessage('Subject deleted successfully!')
    }
  }

  // Add study plan
  async function addPlan(e) {
    e.preventDefault()

    if (!planTitle.trim()) return

    setPlanLoading(true)
    setPlanMessage('')

    const { data, error } = await supabase
      .from('study_plans')
      .insert({
        user_id: session.user.id,
        subject_id: planSubject ? Number(planSubject) : null,
        title: planTitle.trim(),
        description: planDescription.trim(),
        scheduled_date: planDate,
        duration_minutes: Number(planDuration),
        is_completed: false,
      })
      .select()
      .single()

    if (error) {
      setPlanMessage(error.message)
    } else {
      setPlans(previous =>
        [...previous, data].sort((a, b) =>
          a.scheduled_date.localeCompare(b.scheduled_date)
        )
      )

      setPlanTitle('')
      setPlanDescription('')
      setPlanSubject('')
      setPlanDuration('60')
      setPlanDate(new Date().toLocaleDateString('en-CA'))
      setPlanMessage('Study task added successfully!')
    }

    setPlanLoading(false)
  }

  // Complete or undo study task
  async function togglePlan(id, completed) {
    const { error } = await supabase
      .from('study_plans')
      .update({ is_completed: !completed })
      .eq('id', id)

    if (error) {
      setPlanMessage(error.message)
    } else {
      setPlans(previous =>
        previous.map(plan =>
          plan.id === id
            ? { ...plan, is_completed: !completed }
            : plan
        )
      )
    }
  }

  // Delete study task
  async function deletePlan(id) {
    const { error } = await supabase
      .from('study_plans')
      .delete()
      .eq('id', id)

    if (error) {
      setPlanMessage(error.message)
    } else {
      setPlans(previous =>
        previous.filter(plan => plan.id !== id)
      )
      setPlanMessage('Study task deleted!')
    }
  }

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
      const response = await fetch('https://studymate-ai-hrhr.onrender.com/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: question
        })
      })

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
      setChatMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: 'Unable to connect to AI server. Please make sure backend is running on port 5000.'
        }
      ])
    } finally {
      setChatLoading(false)
    }
  }

  // Login and Signup
  async function handleAuth(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
          },
        })

        if (error) throw error

        if (!data.session) {
          setMessage('Account created! Please verify your email before logging in.')
        }
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
    } else {
      setSession(null)
      setMessage('')
    }
  }

  if (checking) {
    return <div className="auth-container">Loading StudyMate AI...</div>
  }

  if (!session) {
    return (
      <div className="auth-container">
        <form className="auth-card" onSubmit={handleAuth}>
          <div className="brand-icon">S</div>
          <h1>StudyMate AI</h1>
          <p>Your personal AI-powered study space</p>

          <h2>{isLogin ? 'Welcome Back!' : 'Create Account'}</h2>

          {!isLogin && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Please wait...' : isLogin ? 'Login' : 'Sign Up'}
          </button>

          {message && <p className="auth-message">{message}</p>}

          <p className="auth-switch">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setMessage('')
              }}
            >
              {isLogin ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </form>
      </div>
    )
  }

  const menuItems = [
    { icon: '⌂', name: 'Dashboard' },
    { icon: '▤', name: 'My Subjects' },
    { icon: '◷', name: 'Study Planner' },
    { icon: '✎', name: 'My Quizzes' },
    { icon: '◫', name: 'Analytics' },
  ]

  const studentName =
    session.user.user_metadata?.full_name ||
    session.user.email

  const completedPlans = plans.filter(plan => plan.is_completed).length

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <h2>StudyMate<span> AI</span></h2>
        </div>

        <p className="menu-label">MENU</p>

        <nav>
          {menuItems.map(item => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="ai-card">
            <div className="ai-icon">✦</div>
            <h3>AI Study Assistant</h3>
            <p>Need help with your studies?</p>
            <button onClick={() => setActivePage('AI Assistant')}>
              Ask AI →
            </button>
          </div>

          <div className="profile">
            <div className="avatar">S</div>
            <div>
              <strong>{studentName}</strong>
              <small>Student Account</small>
            </div>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / {activePage}</p>
            <h2>{activePage}</h2>
          </div>

          <div className="top-actions">
            <button className="notification">♧</button>
            <div className="top-avatar">S</div>
          </div>
        </header>

        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome-section">
              <div>
                <p className="welcome-tag">YOUR PERSONAL LEARNING SPACE</p>
                <h1>Welcome back, {studentName}! 👋</h1>
                <p>Ready to make today a productive learning day?</p>
              </div>
              <div className="welcome-decoration">✦</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Study Tasks</span>
                  <span className="stat-icon purple">◷</span>
                </div>
                <h2>{plans.length}</h2>
                <p>Total study tasks</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Tasks Completed</span>
                  <span className="stat-icon green">✓</span>
                </div>
                <h2>{completedPlans} / {plans.length}</h2>
                <p>Completed study tasks</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Active Subjects</span>
                  <span className="stat-icon orange">▤</span>
                </div>
                <h2>{subjects.length}</h2>
                <p>Your learning subjects</p>
              </div>
<div className="stat-card">
  <div className="stat-top">
    <span>Study Streak</span>
    <span className="stat-icon pink">✦</span>
  </div>
  <h2>
    {plans.some(plan =>
      plan.is_completed &&
      plan.scheduled_date === new Date().toLocaleDateString('en-CA')
    ) ? 1 : 0}
  </h2>
  <p>Study days completed</p>
</div>
              
              
            </section>

            <section className="content-grid">
              <div className="panel schedule-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Today's Study Plan</h3>
                    <p>Your scheduled learning sessions</p>
                  </div>
                  <button
                    className="view-button"
                    onClick={() => setActivePage('Study Planner')}
                  >
                    View all →
                  </button>
                </div>

                {plans.filter(plan =>
                  plan.scheduled_date === new Date().toLocaleDateString('en-CA')
                ).length === 0 ? (
                  <p>No tasks scheduled for today.</p>
                ) : (
                  plans.filter(plan =>
                    plan.scheduled_date === new Date().toLocaleDateString('en-CA')
                  ).map(plan => (
                    <div className="task-row" key={plan.id}>
                      <div className={`task-check ${plan.is_completed ? 'completed' : ''}`}>
                        {plan.is_completed ? '✓' : ''}
                      </div>
                      <div className="task-info">
                        <strong>{plan.title}</strong>
                        <p>{plan.duration_minutes} minutes</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="panel progress-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Study Progress</h3>
                    <p>Completed tasks</p>
                  </div>
                  <span className="progress-icon">↗</span>
                </div>

                <h2>{plans.length ? Math.round(completedPlans / plans.length * 100) : 0}%</h2>
                <p>Overall task completion</p>
              </div>
            </section>
          </>
        )}

        {/* My Subjects */}
        {activePage === 'My Subjects' && (
          <section className="panel" style={{ marginTop: '25px' }}>
            <div className="panel-heading">
              <div>
                <h3>My Subjects 📚</h3>
                <p>Manage your learning subjects</p>
              </div>
            </div>

            <form
              onSubmit={addSubject}
              style={{ display: 'flex', gap: '12px', margin: '20px 0', flexWrap: 'wrap' }}
            >
              <input
                type="text"
                placeholder="Enter subject name"
                value={newSubject}
                onChange={e => setNewSubject(e.target.value)}
                required
                style={{ padding: '12px', flex: '1', minWidth: '180px', border: '1px solid #ccc', borderRadius: '8px' }}
              />
              <button type="submit" disabled={subjectLoading}>
                {subjectLoading ? 'Please wait...' : '+ Add Subject'}
              </button>
            </form>

            {subjectMessage && <p>{subjectMessage}</p>}

            {subjects.length === 0 ? (
              <p>No subjects added yet. Add your first subject!</p>
            ) : (
              subjects.map(subject => (
                <div
                  key={subject.id}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '10px', marginBottom: '12px' }}
                >
                  <strong>📘 {subject.name}</strong>
                  <button onClick={() => deleteSubject(subject.id)}>Delete</button>
                </div>
              ))
            )}
          </section>
        )}

        {/* Study Planner */}
        {activePage === 'Study Planner' && (
          <section className="panel" style={{ marginTop: '25px' }}>
            <div className="panel-heading">
              <div>
                <h3>My Study Planner 📅</h3>
                <p>Plan and organize your study sessions</p>
              </div>
            </div>

            <form
              onSubmit={addPlan}
              style={{ display: 'grid', gap: '14px', margin: '22px 0' }}
            >
              <input
                type="text"
                placeholder="What do you want to study?"
                value={planTitle}
                onChange={e => setPlanTitle(e.target.value)}
                required
                style={{ padding: '12px', border: '1px solid #ccc', borderRadius: '8px' }}
              />

              <textarea
                placeholder="Description (optional)"
                value={planDescription}
                onChange={e => setPlanDescription(e.target.value)}
                style={{ padding: '12px', border: '1px solid #ccc', borderRadius: '8px' }}
              />

              <label>
                Select Subject
                <select
                  value={planSubject}
                  onChange={e => setPlanSubject(e.target.value)}
                  style={{ display: 'block', width: '100%', padding: '12px', marginTop: '6px' }}
                >
                  <option value="">No subject selected</option>
                  {subjects.map(subject => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Study Date
                <input
                  type="date"
                  value={planDate}
                  onChange={e => setPlanDate(e.target.value)}
                  required
                  style={{ display: 'block', width: '100%', padding: '12px', marginTop: '6px' }}
                />
              </label>

              <label>
                Duration (minutes)
                <input
                  type="number"
                  min="1"
                  max="600"
                  value={planDuration}
                  onChange={e => setPlanDuration(e.target.value)}
                  required
                  style={{ display: 'block', width: '100%', padding: '12px', marginTop: '6px' }}
                />
              </label>

              <button type="submit" disabled={planLoading}>
                {planLoading ? 'Saving...' : '+ Add Study Task'}
              </button>
            </form>

            {planMessage && <p>{planMessage}</p>}

            <div style={{ marginTop: '25px' }}>
              <h3>Your Study Tasks</h3>

              {planLoading && plans.length === 0 ? (
                <p>Loading study tasks...</p>
              ) : plans.length === 0 ? (
                <p>No study tasks yet. Create your first one!</p>
              ) : (
                plans.map(plan => {
                  const linkedSubject = subjects.find(
                    subject => subject.id === plan.subject_id
                  )

                  return (
                    <div
                      key={plan.id}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '16px',
                        marginTop: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h4 style={{
                          textDecoration: plan.is_completed ? 'line-through' : 'none'
                        }}>
                          {plan.title}
                        </h4>

                        <p>{plan.description}</p>
                        <small>
                          {linkedSubject?.name || 'No subject'} • {plan.scheduled_date} • {plan.duration_minutes} minutes
                        </small>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => togglePlan(plan.id, plan.is_completed)}
                        >
                          {plan.is_completed ? 'Undo' : 'Complete'}
                        </button>

                        <button onClick={() => deletePlan(plan.id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        )}

        {/* AI Assistant */}
        {activePage === 'AI Assistant' && (
          <section
            className="panel"
            style={{
              marginTop: '25px',
              minHeight: '500px',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div className="panel-heading">
              <div>
                <h3>✦ AI Study Assistant</h3>
                <p>Your personal learning companion</p>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: '300px',
                maxHeight: '450px',
                overflowY: 'auto',
                padding: '15px',
                background: '#f5f7fb',
                borderRadius: '12px',
                margin: '15px 0'
              }}
            >
              {chatMessages.map((msg, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: msg.role === 'user'
                      ? 'flex-end'
                      : 'flex-start',
                    marginBottom: '15px'
                  }}
                >
                  <div
                    style={{
                      maxWidth: '80%',
                      padding: '13px 16px',
                      borderRadius: '12px',
                      background: msg.role === 'user'
                        ? '#2563eb'
                        : '#ffffff',
                      color: msg.role === 'user'
                        ? '#ffffff'
                        : '#142744',
                      lineHeight: '1.6',
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <p>AI Assistant is preparing a response...</p>
              )}
            </div>

            <form
              onSubmit={sendMessage}
              style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
              }}
            >
              <input
                type="text"
                placeholder="Ask your study question..."
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                disabled={chatLoading}
                required
                style={{
                  flex: 1,
                  minWidth: '180px',
                  padding: '14px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '9px'
                }}
              />

              <button type="submit" disabled={chatLoading}>
                {chatLoading ? 'Sending...' : 'Send →'}
              </button>
            </form>
          </section>
        )}
        {/* My Quizzes */}
        {activePage === 'My Quizzes' && (
          <section className="panel" style={{ marginTop: '25px' }}>
            <h2>My Quizzes ✍️</h2>
            <p>Test your knowledge and improve your learning.</p>

            {!quizStarted && (
              <div className="stat-card" style={{ marginTop: '20px' }}>
                <h3>HTML Basics Quiz</h3>
                <p>5 questions to test your HTML knowledge.</p>
                <button onClick={() => setQuizStarted(true)}>
                  Start Quiz
                </button>
              </div>
            )}

            {quizStarted && !quizSubmitted && (
              <div style={{ marginTop: '20px' }}>
                {quizQuestions.map((q, index) => (
                  <div
                    key={index}
                    className="stat-card"
                    style={{ marginBottom: '20px' }}
                  >
                    <h3>
                      Q{index + 1}. {q.question}
                    </h3>

                    {q.options.map((option, optionIndex) => (
                      <label
                        key={optionIndex}
                        style={{
                          display: 'block',
                          padding: '10px',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="radio"
                          name={`question-${index}`}
                          checked={
                            quizAnswers[index] === optionIndex
                          }
                          onChange={() =>
                            setQuizAnswers({
                              ...quizAnswers,
                              [index]: optionIndex
                            })
                          }
                        />
                        {' '}{option}
                      </label>
                    ))}
                  </div>
                ))}

                <button
                  onClick={submitQuiz}
                  disabled={
                    Object.keys(quizAnswers).length !== quizQuestions.length
                  }
                >
                  Submit Quiz
                </button>
              </div>
            )}

            {quizSubmitted && (
              <div className="stat-card" style={{ marginTop: '20px' }}>
                <h2>Quiz Completed! 🎉</h2>
                <h3>Your Score: {quizScore}/5</h3>
                <p>
                  You answered {quizScore} questions correctly.
                </p>
                <button onClick={resetQuiz}>
                  Try Again
                </button>
              </div>
            )}
          </section>
        )}

               {/* Analytics */}
        {activePage === 'Analytics' && (
          <section className="panel" style={{ marginTop: '25px' }}>
            <h2>📊 Learning Analytics</h2>
            <p>Track your learning progress.</p>

            <div className="content-grid" style={{ marginTop: '20px' }}>
              <div className="stat-card">
                <h3>Total Subjects</h3>
                <h2>{subjects.length}</h2>
              </div>

              <div className="stat-card">
                <h3>Quiz Attempts</h3>
                <h2>{quizAttempts}</h2>
              </div>

              <div className="stat-card">
                <h3>Best Quiz Score</h3>
                <h2>{bestQuizScore}/5</h2>
              </div>

              <div className="stat-card">
                <h3>Questions in Quiz</h3>
                <h2>{quizQuestions.length}</h2>
              </div>
            </div>
          </section>
        )} 
                       
        
        
        <footer>
          <span>StudyMate AI</span>
          <span>Learn smarter. Achieve more. ✦</span>
        </footer>
      </main>
    </div>
  )
}

export default App
