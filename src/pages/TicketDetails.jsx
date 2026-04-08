import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function TicketDetails({ ticketId, onBack }) {
  const [ticket, setTicket] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Erro ao carregar perfil:', error)
      return
    }

    setProfile(data)
  }, [])

  const fetchTicket = useCallback(async () => {
    const { data, error } = await supabase
      .from('tickets')
      .select(`
        id,
        title,
        description,
        status,
        created_at,
        category_id,
        user_id,
        categories (
          id,
          name
        )
      `)
      .eq('id', ticketId)
      .single()

    if (error) {
      alert('Erro ao carregar chamado')
      return false
    }

    setTicket(data)
    return true
  }, [ticketId])

  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from('ticket_messages')
      .select(`
        id,
        message,
        created_at,
        user_id
      `)
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true })

    if (error) {
      alert('Erro ao carregar mensagens')
      return false
    }

    setMessages(data)
    return true
  }, [ticketId])

  useEffect(() => {
    let isMounted = true

    const initializePage = async () => {
      setLoading(true)

      const {
        data: { user: currentUser },
        error,
      } = await supabase.auth.getUser()

      if (!isMounted) return

      if (error) {
        console.error('Erro ao obter usuário:', error)
        setLoading(false)
        return
      }

      setUser(currentUser)

      if (currentUser) {
        await fetchProfile(currentUser.id)
      }

      await fetchTicket()
      await fetchMessages()

      if (isMounted) {
        setLoading(false)
      }
    }

    initializePage()

    return () => {
      isMounted = false
    }
  }, [ticketId, fetchProfile, fetchTicket, fetchMessages])

  const handleSendMessage = async () => {
    if (!newMessage.trim()) {
      alert('Digite uma mensagem')
      return
    }

    if (!user) {
      alert('Usuário não autenticado')
      return
    }

    const { error } = await supabase.from('ticket_messages').insert([
      {
        ticket_id: ticketId,
        user_id: user.id,
        message: newMessage.trim(),
      },
    ])

    if (error) {
      alert(error.message)
      return
    }

    setNewMessage('')
    await fetchMessages()
  }

  const handleUpdateStatus = async (newStatus) => {
    const { error } = await supabase
      .from('tickets')
      .update({ status: newStatus })
      .eq('id', ticketId)

    if (error) {
      alert(error.message)
      return
    }

    await fetchTicket()
  }

  if (loading) {
    return <p>Carregando...</p>
  }

  if (!ticket) {
    return (
      <div style={{ maxWidth: '900px', margin: '30px auto' }}>
        <button onClick={onBack}>Voltar</button>
        <p>Chamado não encontrado.</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '900px', margin: '30px auto' }}>
      <button onClick={onBack} style={{ marginBottom: '20px' }}>
        Voltar
      </button>

      <h1>{ticket.title}</h1>
      <p>{ticket.description}</p>
      <p>
        <strong>Status:</strong> {ticket.status}
      </p>
      <p>
        <strong>Categoria:</strong> {ticket.categories?.name || '-'}
      </p>

      {profile?.role === 'admin' && (
        <div style={{ margin: '20px 0' }}>
          <h3>Alterar status</h3>
          <button onClick={() => handleUpdateStatus('open')}>Open</button>{' '}
          <button onClick={() => handleUpdateStatus('in_progress')}>
            In Progress
          </button>{' '}
          <button onClick={() => handleUpdateStatus('resolved')}>
            Resolved
          </button>
        </div>
      )}

      <section style={{ marginTop: '30px' }}>
        <h2>Mensagens</h2>

        {messages.length === 0 ? (
          <p>Nenhuma mensagem ainda.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '10px',
              }}
            >
              <p>{message.message}</p>
              <small>{new Date(message.created_at).toLocaleString()}</small>
            </div>
          ))
        )}
      </section>

      <section style={{ marginTop: '24px' }}>
        <h3>Nova mensagem</h3>

        <textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Digite sua mensagem"
          style={{ width: '100%', minHeight: '100px', padding: '8px' }}
        />

        <div style={{ marginTop: '12px' }}>
          <button onClick={handleSendMessage}>Enviar mensagem</button>
        </div>
      </section>
    </div>
  )
}