import { useState } from 'react';
import { Icon } from './Icon';
import { LOCAL_PHOTOS,WITHHELD_PHOTOS } from '@/lib/data/local-photos';
export type PhotoFields={photo_url?:string|null;photo_credit?:string|null;photo_source?:string|null;photo_license?:string|null};
export function PlacePhoto({place,large=false}:{place:{name:string}&PhotoFields;large?:boolean}){
 const local=LOCAL_PHOTOS[place.name];const resolved: {name:string}&PhotoFields=WITHHELD_PHOTOS.has(place.name)?{name:place.name}:place.photo_url?place:{...place,...local};
 const url=resolved.photo_url; const src=url&&(/^\/photos\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(url))?url:undefined;
 const [failed,setFailed]=useState<string|undefined>();const source=resolved.photo_source?.startsWith('https://commons.wikimedia.org/')?resolved.photo_source:undefined;
 return <figure className="mb-3 overflow-hidden rounded-2xl bg-surface"><div className={`${large?'h-64':'h-40'} relative grid place-items-center`}>{src&&failed!==src?<img src={src} onError={()=>setFailed(src)} loading="lazy" alt={place.name} className="h-full w-full object-cover"/>:<div className="p-4 text-center text-sm text-muted-foreground"><Icon name="image" className="text-3xl"/><p>Foto ainda não verificada</p></div>}</div>{src&&failed!==src&&<figcaption className="p-2 text-[10px] text-muted-foreground">{resolved.photo_credit} · {resolved.photo_license} {source&&<a className="underline" href={source} target="_blank" rel="noopener noreferrer">Fonte</a>}</figcaption>}</figure>;
}
