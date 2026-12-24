import {vi,it,expect} from 'vitest'
vi.mock('../src/lib/supabase',()=>({supabase:null}))
import {LocalStorageRepository,stateKey} from '../src/lib/repository'
import {readBackup} from '../src/lib/backup'
import {createSeedData} from '../src/lib/seed'
const map=new Map<string,string>()
const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v),removeItem:(k:string)=>map.delete(k)}
it('reads legacy data, detects stale tabs and propagates quota errors',()=>{
 map.set(stateKey(null),JSON.stringify(createSeedData()))
 const a=new LocalStorageRepository(storage),b=new LocalStorageRepository(storage)
 const old=b.loadGuest()
 expect(old.dirty).toBe(true)
 a.save({...a.loadGuest(),baseVersion:'v'})
 expect(()=>b.save(old)).toThrow()
 const c=new LocalStorageRepository({...storage,setItem(){throw new DOMException('quota','QuotaExceededError')}})
 expect(()=>c.save(c.loadGuest())).toThrow('quota')
 expect(a.loadGuest().baseVersion).toBe('v')
})
it('round trips v1 and rejects impossible dates and duplicate ids',async()=>{
 const data=createSeedData()
 const parse=()=>readBackup(new File([JSON.stringify({app:'study-webhub',data,version:1,exportedAt:new Date().toISOString()})],'a'))
 expect((await parse()).data).toEqual(data)
 data.economy.dailyActivity['2025-02-29']=1
 await expect(parse()).rejects.toThrow()
 data.economy.dailyActivity={}
 data.subjects.push(data.subjects[0])
 await expect(parse()).rejects.toThrow()
})
