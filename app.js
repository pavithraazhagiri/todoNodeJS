const express = require('express')
const app = express()
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const isValid = require('date-fns/isValid')
const {format} = require('date-fns')
const dbPath = path.join(__dirname, 'todoApplication.db')
app.use(express.json())
let db = null
const initialiseDbAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('server running at http://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Error: ${e}`)
    process.exit(1)
  }
}
initialiseDbAndServer()

const putCheckValidity = (request, response, next) => {
  let {priority, status, category, dueDate, todo} = request.body
  request.priority = priority
  request.status = status
  request.category = category
  request.dueDate = dueDate
  request.todo = todo
  next()
}
const checkValidity = (request, response, next) => {
  let {priority, status, category, dueDate, search_q, todo, date} = request
  let isPriorityValid
  let isStatusValid
  let isCategoryValid
  let isValidDate
  let text
  if (priority !== undefined) {
    isPriorityValid =
      priority === 'HIGH' || priority === 'MEDIUM' || priority === 'LOW'
    text = 'Priority'
  }
  if (status !== undefined) {
    isStatusValid =
      status === 'TO DO' || status === 'IN PROGRESS' || status === 'DONE'
    text = 'Status'
  }
  if (category !== undefined) {
    isCategoryValid =
      category === 'WORK' || category === 'HOME' || category === 'LEARNING'
    text = 'Category'
  }
  if (dueDate !== undefined) {
    isValidDate = isValid(new Date(dueDate))
    text = 'Due Date'
  }
  if (date !== undefined) {
    isValidDate = isValid(new Date(date))
    text = 'Due Date'
  }
  if (search_q !== undefined) {
    next()
  } else if (todo !== undefined) {
    next()
  } else if (
    isPriorityValid ||
    isStatusValid ||
    isCategoryValid ||
    isValidDate
  ) {
    next()
  } else {
    response.status(400)
    if (text === 'Due Date') {
      response.send(`Invalid ${text}`)
    } else {
      response.send(`Invalid Todo ${text}`)
    }
  }
}
const getCheckValidity = (request, response, next) => {
  let {priority, status, category, dueDate, search_q, date} = request.query
  request.priority = priority
  request.status = status
  request.category = category
  request.dueDate = dueDate
  request.search_q = search_q
  request.date = date
  next()
}
const postCheckValidity = (request, response, next) => {
  let {priority, status, category, dueDate} = request
  const isPriorityValid =
    priority === 'HIGH' || priority === 'MEDIUM' || priority === 'LOW'
  const isStatusValid =
    status === 'TO DO' || status === 'IN PROGRESS' || status === 'DONE'
  const isCategoryValid =
    category === 'WORK' || category === 'HOME' || category === 'LEARNING'
  const isValidDate = isValid(new Date(dueDate))
  if (isPriorityValid && isStatusValid && isCategoryValid && isValidDate) {
    next()
  } else {
    if (!isPriorityValid) {
      response.status(400)
      response.send('Invalid Todo Priority')
    } else if (!isStatusValid) {
      response.status(400)
      response.send('Invalid Todo Status')
    } else if (!isCategoryValid) {
      response.status(400)
      response.send('Invalid Todo Category')
    } else if (!isValidDate) {
      response.status(400)
      response.send('Invalid Due Date')
    }
  }
}
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getToDoQuery = `SELECT * FROM todo WHERE id=${todoId}`
  const todoDetails = await db.get(getToDoQuery)
  response.send({
    id: todoDetails.id,
    todo: todoDetails.todo,
    priority: todoDetails.priority,
    status: todoDetails.status,
    category: todoDetails.category,
    dueDate: todoDetails.due_date,
  })
})

app.post(
  '/todos/',
  putCheckValidity,
  postCheckValidity,
  async (request, response) => {
    const todoDetails = request.body
    const {id, todo, priority, status, category, dueDate} = todoDetails
    const formattedDueDate = format(new Date(dueDate), 'yyyy-MM-dd')
    const insertQuery = `INSERT INTO todo (id, todo, priority, status, category, due_date) 
    VALUES (${id},'${todo}','${priority}','${status}','${category}','${formattedDueDate}')`

    const dbValue = await db.run(insertQuery)
    console.log(dbValue)
    response.send('Todo Successfully Added')
  },
)

app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const deleteQuery = `DELETE FROM todo WHERE id=${todoId}`
  await db.run(deleteQuery)
  response.send('Todo Deleted')
})

app.put(
  '/todos/:todoId/',
  putCheckValidity,
  checkValidity,
  async (request, response) => {
    const {todoId} = request.params
    const {status, priority, todo, category, dueDate} = request.body

    let updateColumn
    let updateValue
    let responseText
    if (status !== undefined) {
      updateColumn = 'status'
      updateValue = status
      responseText = 'Status Updated'
    } else if (priority !== undefined) {
      updateColumn = 'priority'
      updateValue = priority
      responseText = 'Priority Updated'
    } else if (todo !== undefined) {
      updateColumn = 'todo'
      updateValue = todo
      responseText = 'Todo Updated'
    } else if (category !== undefined) {
      updateColumn = 'category'
      updateValue = category
      responseText = 'Category Updated'
    } else if (dueDate !== undefined) {
      updateColumn = 'due_date'
      updateValue = dueDate
      responseText = 'Due Date Updated'
    }
    const updateQuery = `UPDATE todo SET ${updateColumn}='${updateValue}' WHERE id=${todoId}`
    await db.run(updateQuery)
    response.send(responseText)
  },
)

app.get(
  '/todos/',
  getCheckValidity,
  checkValidity,
  async (request, response) => {
    const {
      status = '',
      priority = '',
      search_q = '',
      category = '',
    } = request.query

    const getQuery = `SELECT * FROM todo WHERE priority LIKE '%${priority}%' AND status LIKE '%${status}%'
    AND todo LIKE '%${search_q}%' AND category LIKE '%${category}%'`
    const resultToDos = await db.all(getQuery)
    const finalArray = resultToDos.map(eachObject => ({
      id: eachObject.id,
      todo: eachObject.todo,
      priority: eachObject.priority,
      status: eachObject.status,
      category: eachObject.category,
      dueDate: eachObject.due_date,
    }))
    response.send(finalArray)
  },
)

app.get(
  '/agenda/',
  getCheckValidity,
  checkValidity,
  async (request, response) => {
    const {date} = request.query

    const formattedDate = format(new Date(date), 'yyyy-MM-dd')
    const getQuery = `SELECT * FROM todo WHERE due_date='${formattedDate}'`

    const todoArray = await db.all(getQuery)
    const finalArray = todoArray.map(eachObject => ({
      id: eachObject.id,
      todo: eachObject.todo,
      priority: eachObject.priority,
      status: eachObject.status,
      category: eachObject.category,
      dueDate: eachObject.due_date,
    }))
    console.log(finalArray)
    response.send(finalArray)
  },
)
module.exports = app
