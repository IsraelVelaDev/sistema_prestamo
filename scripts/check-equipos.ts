import { db } from '../src/lib/db';

async function main() {
  const equipos = await db.equipo.findMany({
    where: { activo: true, estado: 'DISPONIBLE' },
    select: { id: true, codigo: true, nombre: true, categoria: true },
    orderBy: { categoria: 'asc' },
    take: 10
  });
  console.log(JSON.stringify(equipos, null, 2));
}

main().catch(console.error);
