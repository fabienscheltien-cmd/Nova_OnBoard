import { describe, it, expect } from 'vitest';
import { topics, searchTopics, validateGuide } from './onboarding';
describe('Nova onboarding rules',()=>{
 it('covers telephone response',()=>{expect(topics.find(t=>t.id==='telephone')?.lessons.flatMap(l=>l.points).join(' ')).toContain('Annoncer le nom de l’entreprise');});
 it('requires earliest possible absence notice',()=>{expect(topics.find(t=>t.id==='ponctualite')?.lessons.flatMap(l=>l.points).join(' ')).toContain('au plus tôt');});
 it('covers clothing requirements',()=>{expect(topics.find(t=>t.id==='presentation')?.lessons.flatMap(l=>l.points).join(' ')).toContain('Respecter la tenue et les chaussures prescrites');});
 it('covers electronic signature without impersonation',()=>{expect(topics.find(t=>t.id==='numerique')?.lessons.flatMap(l=>l.points).join(' ')).toContain('Ne jamais signer à la place d’un tiers');});
 it('finds telephone despite missing accents',()=>{expect(searchTopics('telephonique').map(t=>t.id)).toContain('telephone');});
 it('filters hard skills separately',()=>{expect(searchTopics('','Hard skills').length).toBe(topics.filter(t=>t.skill==='Hard skills').length);expect(searchTopics('','Hard skills').every(t=>t.skill==='Hard skills')).toBe(true);});
 it('introduces NOVA and its four poles',()=>{expect(topics.find(t=>t.id==='nova')?.lessons.flatMap(l=>l.points).join(' ')).toContain('Nova Zen');});
 it('covers every Nova Store application',()=>{const ids=topics.map(t=>t.id);for(const id of ['pass','score','assist','space','desk','play','report'])expect(ids).toContain(id);});
 it('never embeds a password in the content',()=>{expect(JSON.stringify(topics)).not.toMatch(/Nov@/);});
 it('uses the Nova phone greeting',()=>{expect(JSON.stringify(topics.find(t=>t.id==='telephone'))).toContain('Accueil, [nom du site], bonjour');});
 it('lists the four poles',()=>{const txt=JSON.stringify(topics.find(t=>t.id==='nova'));for(const w of ['Nova Accueil','Nova Zen','Nova Event','Nova Expert'])expect(txt).toContain(w);});
 it('accepts a nonempty PDF',()=>expect(validateGuide({size:100,type:'application/pdf'})).toBeNull());
 it('rejects documents above 20 MB',()=>expect(validateGuide({size:20*1024*1024+1,type:'application/pdf'})).not.toBeNull());
 it('rejects executable files',()=>expect(validateGuide({size:100,type:'application/x-msdownload'})).not.toBeNull());
});
