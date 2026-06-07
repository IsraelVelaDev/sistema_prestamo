import { db } from '../src/lib/db';

async function main() {
  const users = await db.usuario.findMany({
    take: 3,
    select: { id: true, email: true, nombre: true, role: true }
  });
  console.log(JSON.stringify(users, null, 2));
}

main().catch(console.error);
