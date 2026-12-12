import {Firestore,Transaction} from 'firebase-admin/firestore';
import {hashPoint,normalize} from './geo';
/** Read all dependencies before caller writes. Only approved projection fields are indexed. */
export async function searchFields(tx:Transaction,db:Firestore,projection:any,override?:{resource?:any;pricing?:{id:string;value:any}}){
 const snapshots=await tx.get(db.collection('resources').where('turfId','==',projection.id));
 const approved=new Set((projection.resources??[]).map((r:any)=>r.id));
 const resources=snapshots.docs.map(d=>override?.resource?.id===d.id?override.resource:{id:d.id,...d.data()}).filter((r:any)=>r.active&&approved.has(r.id));
 const prices=resources.length?await tx.getAll(...resources.map(r=>db.collection('pricingRules').doc(r.id))):[];
 const values=prices.map(p=>override?.pricing?.id===p.id?override.pricing.value:p.data()).filter(p=>p?.version>=1&&Number.isSafeInteger(p.baseUnitPricePaise)&&p.baseUnitPricePaise>=0).map(p=>p!.baseUnitPricePaise*2);
 return {searchVersion:1,geohash:hashPoint(projection.coordinates),cityKey:normalize(projection.address.city),areaKey:normalize(projection.address.area),sportKeys:[...new Set((projection.sports as string[]).map(normalize))],hasPrice:values.length>0,minBasePricePaise:values.length?Math.min(...values):null};
}
