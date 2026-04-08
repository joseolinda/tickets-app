import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard({ onSelectTicket }) {
  const [user, setUser] = useState(null)
  const [tickets, setTickets] = useState([])
  const [categories, setCategories] = useState([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      console.error('Erro ao carregar categorias:', error)
      return
    }

    setCategories(data)
  }, [])

  const fetchTickets = useCallback(async () => {
    const { data, error } = await supabase
      .from('tickets')
      .select(`
        id,
        title,
        description,
        status,
        created_at,
        categories (
          id,
          name
        )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar chamados:', error)
      return
    }

    setTickets(data)
  }, [])

  const initializePage = useCallback(async () => {
    const {
      data: { user: currentUser },
      error,
    } = await supabase.auth.getUser()

    if (error) {
      console.error('Erro ao obter usuário:', error)
      setLoading(false)
      return
    }

    setUser(currentUser)

    await Promise.all([fetchCategories(), fetchTickets()])
    setLoading(false)
  }, [fetchCategories, fetchTickets])

  useEffect(() => {
    initializePage()
  }, [initializePage])

  const handleCreateTicket = async (e) => {
    e.preventDefault()

    if (!title.trim() || !description.trim() || !categoryId) {
      alert('Preencha todos os campos')
      return
    }

    if (!user) {
      alert('Usuário não autenticado')
      return
    }

    setSaving(true)

    const { error } = await supabase.from('tickets').insert([
      {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        user_id: user.id,
        status: 'open',
      },
    ])

    setSaving(false)

    if (error) {
      alert(error.message)
      return
    }

    setTitle('')
    setDescription('')
    setCategoryId('')

    await fetchTickets()
    alert('Chamado criado com sucesso!')
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (loading) {
    return <p>Carregando...</p>
  }

  return (
    <div style={{ maxWidth: '900px', margin: '30px auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <h1>Sistema de Chamados</h1>
        <button onClick={handleLogout}>Sair</button>
      </div>

      <section style={{ marginBottom: '32px' }}>
        <h2>Novo chamado</h2>

        <form onSubmit={handleCreateTicket}>
          <div style={{ marginBottom: '12px' }}>
            <input
              type="text"
              placeholder="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <textarea
              placeholder="Descrição"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ width: '100%', padding: '8px', minHeight: '100px' }}
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            >
              <option value="">Selecione uma categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Abrir chamado'}
          </button>
        </form>
      </section>

      <section>
        <h2>Meus chamados</h2>

        {tickets.length === 0 ? (
          <p>Nenhum chamado encontrado.</p>
        ) : (
          tickets.map((ticket) => (
            <div
              key={ticket.id}
              style={{
                border: '1px solid #ccc',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '12px',
              }}
            >
              <h3>{ticket.title}</h3>
              <p>{ticket.description}</p>
              <p>
                <strong>Status:</strong> {ticket.status}
              </p>
              <p>
                <strong>Categoria:</strong> {ticket.categories?.name || '-'}
              </p>
              <button onClick={() => onSelectTicket(ticket.id)}>
                Ver detalhes
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  )
}