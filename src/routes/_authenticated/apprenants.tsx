import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { UserPlus, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProgress } from '@/components/nova/progress-context';
export const Route=createFileRoute('/_authenticated/apprenants')({head:()=>({meta:[{title:'Choisir un apprenant · Nova Onboard'},{name:'description',content:'Choisir la personne qui suit le parcours Nova.'},{property:'og:title',content:'Apprenants · Nova Onboard'},{property:'og:description',content:'Votre parcours individuel Nova.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Apprenants});
function Apprenants(){
  const {userId}=Route.useRouteContext();const [name,setName]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const client=useQueryClient();const navigate=useNavigate();const {chooseLearner}=useProgress();
  const learners=useQuery({queryKey:['learners',userId],queryFn:async()=>{const {data,error}=await supabase.from('learners').select('id,name,completed').eq('user_id',userId).order('updated_at',{ascending:false}).limit(100);if(error)throw error;return data}});
  async function choose(id:string,completed:string[]){chooseLearner(id,completed);await navigate({to:'/parcours'});}
  async function add(e:React.FormEvent){e.preventDefault();if(!name.trim())return;setBusy(true);setError('');const {data,error}=await supabase.from('learners').insert({user_id:userId,name:name.trim()}).select('id,completed').single();setBusy(false);if(error||!data){setError('Impossible de créer cet apprenant.');return;}await client.invalidateQueries({queryKey:['learners']});await choose(data.id,data.completed);}
  return <main className="page-content"><h1 className="page-title">Qui suit le parcours ?</h1><div className="mt-8 space-y-3">{learners.data?.map(l=><Button key={l.id} variant="outline" className="w-full justify-between" onClick={()=>choose(l.id,l.completed)}>{l.name}<ArrowRight/></Button>)}</div>{learners.isError&&<p role="alert">Impossible de charger les apprenants.</p>}<form onSubmit={add} className="mt-8 flex max-w-lg flex-wrap gap-3"><label htmlFor="learner-name" className="w-full text-sm font-medium">Prénom et nom</label><Input id="learner-name" value={name} maxLength={120} onChange={e=>setName(e.target.value)} required className="min-w-0 flex-1"/><Button disabled={busy||!name.trim()} type="submit"><UserPlus/>Commencer</Button></form>{error&&<p role="alert" className="mt-3 text-destructive">{error}</p>}</main>;
}
