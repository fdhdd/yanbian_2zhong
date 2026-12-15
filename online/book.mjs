// One SQLite database per public campus. Both backends bind values, never SQL fragments.
export class CampusBook {
  constructor(query){
    this.query=query
    query('CREATE TABLE IF NOT EXISTS campus (id INTEGER PRIMARY KEY, serial INTEGER, snow INTEGER, last INTEGER)')
    query('INSERT OR IGNORE INTO campus VALUES (1,0,0,0)')
    query('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER, name TEXT, text TEXT, stamp INTEGER, owner TEXT)')
    query('CREATE TABLE IF NOT EXISTS classmates (id INTEGER PRIMARY KEY AUTOINCREMENT, cohort TEXT NOT NULL, owner TEXT NOT NULL, name TEXT NOT NULL, seen INTEGER NOT NULL, author INTEGER, UNIQUE(cohort,owner))')
    query('CREATE INDEX IF NOT EXISTS class_recent ON classmates(cohort,id)')
    query('CREATE TABLE IF NOT EXISTS yearbook (id INTEGER PRIMARY KEY AUTOINCREMENT, cohort TEXT NOT NULL, owner TEXT NOT NULL, name TEXT NOT NULL, author INTEGER, text TEXT NOT NULL, stamp INTEGER NOT NULL, UNIQUE(cohort,owner))')
    query('CREATE INDEX IF NOT EXISTS class_entries ON yearbook(cohort,id)')
    query('CREATE TABLE IF NOT EXISTS snowmen (id TEXT PRIMARY KEY,data TEXT NOT NULL)')
  }
  snowList(){return this.query('SELECT data FROM snowmen').map(r=>JSON.parse(r.data))}
  putSnow(item){
    this.query('INSERT INTO snowmen(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',item.id,JSON.stringify(item))
  }
  removeSnow(id){this.query('DELETE FROM snowmen WHERE id=?',id)}
  visit(p,now){
    this.query('INSERT INTO classmates(cohort,owner,name,seen,author) VALUES(?,?,?,?,?) ON CONFLICT(cohort,owner) DO UPDATE SET name=excluded.name,seen=excluded.seen,author=excluded.author',
      p.group,p.owner,p.name,now,p.id)
  }
  classPage(p,kind,before){
    const cols=kind==='album'?'text,stamp FROM yearbook':'seen AS stamp FROM classmates'
    const rows=this.query('SELECT id,author,name,owner=? AS mine,'+cols+' WHERE cohort=? AND id<? ORDER BY id DESC LIMIT 21',
      p.owner,p.group,before||Number.MAX_SAFE_INTEGER)
    return {t:'classPage',kind,group:p.group,before,more:rows.length>20,rows:rows.slice(0,20)}
  }
  inscribe(p,text,now){
    this.query('INSERT INTO yearbook(cohort,owner,name,author,text,stamp) VALUES(?,?,?,?,?,?) ON CONFLICT(cohort,owner) DO UPDATE SET name=excluded.name,author=excluded.author,text=excluded.text,stamp=excluded.stamp',
      p.group,p.owner,p.name,p.id,text,now)
  }
  forget(p,visit=false){
    this.query('DELETE FROM yearbook WHERE cohort=? AND owner=?',p.group,p.owner)
    if(visit)this.query('DELETE FROM classmates WHERE cohort=? AND owner=?',p.group,p.owner)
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
