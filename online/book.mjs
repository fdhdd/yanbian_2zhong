// One SQLite database per public campus. Both backends bind values, never SQL fragments.
export class CampusBook {
  constructor(query){
    this.query=query
    query('CREATE TABLE IF NOT EXISTS campus (id INTEGER PRIMARY KEY, serial INTEGER, snow INTEGER, last INTEGER)')
    query('INSERT OR IGNORE INTO campus VALUES (1,0,0,0)')
    query('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER, name TEXT, text TEXT, stamp INTEGER, owner TEXT)')
  }
  read(){return this.query('SELECT serial,snow,last FROM campus WHERE id=1')[0]}
  issue(){return this.query('UPDATE campus SET serial=serial+1 WHERE id=1 RETURNING serial')[0].serial}
  build(step,id){
    const [row]=this.query('UPDATE campus SET snow=snow+1,last=? WHERE id=1 AND snow=? AND snow<3 AND last<>? RETURNING snow,last',id,step,id)
    return row||this.read()
  }
  write(p,text,stamp){
    return this.query('INSERT INTO notes(author,name,text,stamp,owner) VALUES (?,?,?,?,?) RETURNING id,author,name,text,stamp',
      p.id,p.name,text,stamp,p.owner)[0]
  }
  page(owner,before){
    const rows=this.query('SELECT id,author,name,text,stamp,owner=? AS mine FROM notes WHERE id<? ORDER BY id DESC LIMIT 21',
      owner,before||Number.MAX_SAFE_INTEGER)
    return {t:'page',before,more:rows.length>20,rows:rows.slice(0,20).reverse()}
  }
  erase(owner,key){
    return this.query('DELETE FROM notes WHERE id=? AND owner=? RETURNING id',key,owner).length>0
  }
}
