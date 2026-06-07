import { db } from '../src/lib/db';

async function main() {
  const equipos = await db.equipo.findMany({
    where: { 
      activo: true, 
      estado: 'DISPONIBLE',
      categoria: { in: ['Proyector', 'Pantalla'] }
    },
    select: { id: true, codigo: true, nombre: true, categoria: true },
    orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }]
  });
  console.log(JSON.stringify(equipos, null, 2));
}

main().catch(console.error);
