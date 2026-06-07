import { db } from '../src/lib/db';

async function main() {
  const solicitudes = await db.solicitud.findMany({
    where: { usuarioId: 'cmn2gydu70001m35zxskoalck' },
    select: {
      codigo: true,
      estado: true,
      createdAt: true,
      equipo: { select: { nombre: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  console.log(JSON.stringify(solicitudes, null, 2));
}

main().catch(console.error);
