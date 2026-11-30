// ============================================================================
// AULA 13 - PROGRAMAÇÃO BACK-END I: INTEGRAÇÃO EXPRESS + SUPABASE
// Ciclo Final do CRUD: UPDATE (PUT / PATCH) e DELETE com Precisão Cirúrgica
// ============================================================================

const express = require('express');
const cors = require('cors');
const supabase = require('./src/config/supabaseClient');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares essenciais para interpretar JSON no req.body
app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------------
// [R] READ - Listar todos os produtos ativos (Aula 11)
// ----------------------------------------------------------------------------
app.get('/api/consultas', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('Consultas')
      .select('*')
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao buscar consultas.' });
  }
});

// ----------------------------------------------------------------------------
// [C] CREATE - Cadastrar um novo produto (Aula 12)
// ----------------------------------------------------------------------------
app.post('/api/consultas', async (req, res) => {
  try {
    const { paciente, procedimento, realizado } = req.body;

    if (!paciente || !procedimento || realizado === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: paciente, procedimento e realizado.'
      });
    }

    const { data, error } = await supabase
      .from('Consultas')
      .insert([
        { 
            "paciente": paciente,
            "procedimento": procedimento,
            "realizado": realizado
        }
    ])
      .select();

    if (error) {
        return res.status(400).json({ erro: error.message });
    }

    return res.status(201).json({
      mensagem: 'Consulta cadastrada com sucesso!',
      produto: data[0]
    });
  } catch (err) {
        return res.status(500).json({ erro: 'Falha interna ao registrar a consulta.',
        detalhes: err.message });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE TOTAL (PUT) - Substitui todos os dados do produto pelo ID
// ----------------------------------------------------------------------------
app.put('/api/consultas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL
    const { paciente, procedimento, realizado } = req.body;

    // 1. O Porteiro: Validação básica do ID e campos obrigatórios do PUT
    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID informado na URL deve ser numérico.' });
    }
    if (!paciente || !procedimento || realizado === undefined) {
      return res.status(400).json({
        erro: 'No método PUT, envie todos os campos: paciente, procedimento e realizado.'
      });
    }

    // 2. Execução com Mira Cirúrgica (.eq) + .select() para confirmar alteração
    const { data, error } = await supabase
      .from('Consultas')
      .update({
        paciente,
        procedimento,
        realizado: realizado !== undefined ? realizado : true
      })
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    // 3. O Arquivista: Verifica se algum registro foi realmente encontrado
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Consulta com ID ${id} não encontrada para atualização!`
      });
    }

    return res.status(200).json({
      mensagem: 'Consulta atualizado por completo (PUT)!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE PARCIAL (PATCH) - Altera apenas os campos enviados no JSON
// ----------------------------------------------------------------------------
app.patch('/api/consultas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const camposParaAtualizar = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }
    if (!camposParaAtualizar || Object.keys(camposParaAtualizar).length === 0) {
      return res.status(400).json({ erro: 'Envie ao menos um campo no corpo da requisição.' });
    }

    const { data, error } = await supabase
      .from('Consultas')
      .update(camposParaAtualizar)
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({ erro: `Consulta ID ${id} não encontrado.` });
    }

    return res.status(200).json({
      mensagem: 'Consulta retocada com sucesso (PATCH)!',
      produto: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [D] DELETE CIRÚRGICO - Remove permanentemente apenas o ID especificado
// ----------------------------------------------------------------------------
app.delete('/api/consultas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID deve ser um número válido.' });
    }

    // Executa exclusão garantindo que afete APENAS o ID correto
    const { data, error } = await supabase
      .from('Consultas')
      .delete()
      .eq('id', id) // SEM ISSO, APAGARIA A TABELA INTEIRA!
      .select();    // Retorna a linha apagada para sabermos se ela existia

    if (error) return res.status(400).json({ erro: error.message });

    // Se data vier vazio, o ID não existia no banco
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Consulta com ID ${id} não encontrada para exclusão!`
      });
    }

    return res.status(200).json({
      mensagem: 'Consulta excluída permanentemente com sucesso!',
      produto_apagado: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao excluir consulta.' });
  }
});

// ----------------------------------------------------------------------------
// [D-SOFT] BÔNUS ARQUITETURAL: SOFT DELETE (Exclusão Lógica)
// Em sistemas reais, desativamos o registro para preservar histórico de vendas!
// ----------------------------------------------------------------------------
app.patch('/api/consultas/:id/realizado', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('Consultas')
      .update({ realizado: false })
      .eq('id', id)
      .select();

    if (error) return res.status(400).json({ erro: error.message });
    if (data.length === 0) return res.status(404).json({ erro: 'Consulta não encontrada.' });

    return res.status(200).json({
      mensagem: 'Consulta arquivada (Soft Delete) com sucesso!',
      consulta: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no Soft Delete.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}/api`);
});