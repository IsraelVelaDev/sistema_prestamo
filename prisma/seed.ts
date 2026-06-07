import { PrismaClient, Role, EquipoStatus, SolicitudStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// Helper para generar fechas relativas
function getRelativeDate(daysFromNow: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  return date
}

// Helper para generar código único
function generateCodigo(prefix: string, num: number): string {
  return `${prefix}-${String(num).padStart(4, '0')}`
}

async function main() {
  console.log('🌱 Iniciando seed de datos demo...\n')

  // ==========================================
  // LIMPIAR DATOS EXISTENTES
  // ==========================================
  console.log('🧹 Limpiando datos existentes...')
  await prisma.devolucion.deleteMany()
  await prisma.solicitud.deleteMany()
  await prisma.equipo.deleteMany()
  await prisma.usuario.deleteMany()
  console.log('✅ Datos limpiados\n')

  // ==========================================
  // CREAR USUARIOS
  // ==========================================
  console.log('👤 Creando usuarios...')

  const passwordHash = await bcrypt.hash('password123', 10)

  // Administradores (2)
  const admin1 = await prisma.usuario.create({
    data: {
      email: 'admin@universidad.edu',
      password: passwordHash,
      nombre: 'Carlos',
      apellido: 'Mendoza',
      telefono: '+52 55 1234 5678',
      role: Role.ADMIN,
    },
  })

  const admin2 = await prisma.usuario.create({
    data: {
      email: 'sofia.torres@universidad.edu',
      password: passwordHash,
      nombre: 'Sofía',
      apellido: 'Torres',
      telefono: '+52 55 2345 6789',
      role: Role.ADMIN,
    },
  })

  // Director (1)
  const director = await prisma.usuario.create({
    data: {
      email: 'director@universidad.edu',
      password: passwordHash,
      nombre: 'Ana',
      apellido: 'García',
      telefono: '+52 55 3456 7890',
      role: Role.DIRECTOR,
    },
  })

  // Profesores (5)
  const profesores = await Promise.all([
    prisma.usuario.create({
      data: {
        email: 'juan.perez@universidad.edu',
        password: passwordHash,
        nombre: 'Juan',
        apellido: 'Pérez',
        telefono: '+52 55 4567 8901',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'maria.rodriguez@universidad.edu',
        password: passwordHash,
        nombre: 'María',
        apellido: 'Rodríguez',
        telefono: '+52 55 5678 9012',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'pedro.sanchez@universidad.edu',
        password: passwordHash,
        nombre: 'Pedro',
        apellido: 'Sánchez',
        telefono: '+52 55 6789 0123',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'laura.martinez@universidad.edu',
        password: passwordHash,
        nombre: 'Laura',
        apellido: 'Martínez',
        telefono: '+52 55 7890 1234',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'roberto.lopez@universidad.edu',
        password: passwordHash,
        nombre: 'Roberto',
        apellido: 'López',
        telefono: '+52 55 8901 2345',
        role: Role.USER,
      },
    }),
  ])

  // Estudiantes (8)
  const estudiantes = await Promise.all([
    prisma.usuario.create({
      data: {
        email: 'ana.gonzalez@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Ana',
        apellido: 'González',
        telefono: '+52 55 1111 2222',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'carlos.hernandez@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Carlos',
        apellido: 'Hernández',
        telefono: '+52 55 2222 3333',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'diana.flores@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Diana',
        apellido: 'Flores',
        telefono: '+52 55 3333 4444',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'eduardo.ramirez@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Eduardo',
        apellido: 'Ramírez',
        telefono: '+52 55 4444 5555',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'fernanda.castro@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Fernanda',
        apellido: 'Castro',
        telefono: '+52 55 5555 6666',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'gabriel.morales@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Gabriel',
        apellido: 'Morales',
        telefono: '+52 55 6666 7777',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'isabel.vargas@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Isabel',
        apellido: 'Vargas',
        telefono: '+52 55 7777 8888',
        role: Role.USER,
      },
    }),
    prisma.usuario.create({
      data: {
        email: 'jorge.mendoza@estudiante.universidad.edu',
        password: passwordHash,
        nombre: 'Jorge',
        apellido: 'Mendoza',
        telefono: '+52 55 8888 9999',
        role: Role.USER,
      },
    }),
  ])

  console.log(`✅ ${2 + 1 + profesores.length + estudiantes.length} usuarios creados\n`)

  // ==========================================
  // CREAR EQUIPOS
  // ==========================================
  console.log('📺 Creando equipos...')

  const equiposData = [
    // Proyectores (8)
    { codigo: 'PROY-001', nombre: 'Proyector Epson PowerLite 1781W', descripcion: 'Proyector portátil de 3200 lúmenes, ideal para salones de clase', categoria: 'Proyector', marca: 'Epson', modelo: 'PowerLite 1781W', numeroSerie: 'EP2024001', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 1' },
    { codigo: 'PROY-002', nombre: 'Proyector BenQ MS550', descripcion: 'Proyector de 3600 lúmenes para presentaciones', categoria: 'Proyector', marca: 'BenQ', modelo: 'MS550', numeroSerie: 'BQ2024002', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 1' },
    { codigo: 'PROY-003', nombre: 'Proyector Sony VPL-DW120', descripcion: 'Proyector WXGA de 2600 lúmenes', categoria: 'Proyector', marca: 'Sony', modelo: 'VPL-DW120', numeroSerie: 'SY2024003', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Prof. Juan Pérez' },
    { codigo: 'PROY-004', nombre: 'Proyector ViewSonic PA503X', descripcion: 'Proyector XGA de 3800 lúmenes', categoria: 'Proyector', marca: 'ViewSonic', modelo: 'PA503X', numeroSerie: 'VS2024004', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 2' },
    { codigo: 'PROY-005', nombre: 'Proyector Optoma EH412', descripcion: 'Proyector Full HD de 4500 lúmenes para auditorios', categoria: 'Proyector', marca: 'Optoma', modelo: 'EH412', numeroSerie: 'OP2024005', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 2' },
    { codigo: 'PROY-006', nombre: 'Proyector LG PH550', descripcion: 'Miniproyector portátil LED de 550 lúmenes', categoria: 'Proyector', marca: 'LG', modelo: 'PH550', numeroSerie: 'LG2024006', estado: EquipoStatus.MANTENIMIENTO, ubicacion: 'Taller de Servicio', observaciones: 'Reparación de lente - ETA: 15/04/2024' },
    { codigo: 'PROY-007', nombre: 'Proyector NEC M403W', descripcion: 'Proyector WXGA de 4000 lúmenes', categoria: 'Proyector', marca: 'NEC', modelo: 'M403W', numeroSerie: 'NC2024007', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 3' },
    { codigo: 'PROY-008', nombre: 'Proyector Acer H6517BD', descripcion: 'Proyector Full HD de 3500 lúmenes', categoria: 'Proyector', marca: 'Acer', modelo: 'H6517BD', numeroSerie: 'AC2024008', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén A - Estante 3' },

    // Cámaras (6)
    { codigo: 'CAM-001', nombre: 'Cámara Sony Alpha 6400', descripcion: 'Cámara mirrorless 4K con lente 18-135mm', categoria: 'Cámara', marca: 'Sony', modelo: 'Alpha 6400', numeroSerie: 'SY2024010', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén B - Estante 1' },
    { codigo: 'CAM-002', nombre: 'Cámara Canon EOS R50', descripcion: 'Cámara mirrorless para fotografía y video 4K', categoria: 'Cámara', marca: 'Canon', modelo: 'EOS R50', numeroSerie: 'CA2024011', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Diana Flores' },
    { codigo: 'CAM-003', nombre: 'Cámara Panasonic Lumix GH6', descripcion: 'Cámara profesional de video 4K/60fps', categoria: 'Cámara', marca: 'Panasonic', modelo: 'Lumix GH6', numeroSerie: 'PA2024012', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén B - Estante 1' },
    { codigo: 'CAM-004', nombre: 'Cámara Nikon Z50', descripcion: 'Cámara mirrorless APS-C de 20.9MP', categoria: 'Cámara', marca: 'Nikon', modelo: 'Z50', numeroSerie: 'NK2024013', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén B - Estante 2' },
    { codigo: 'CAM-005', nombre: 'Cámara GoPro Hero 12', descripcion: 'Cámara de acción 5.3K waterproof', categoria: 'Cámara', marca: 'GoPro', modelo: 'Hero 12', numeroSerie: 'GP2024014', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén B - Estante 2' },
    { codigo: 'CAM-006', nombre: 'Cámara DJI Osmo Pocket 3', descripcion: 'Cámara de bolsillo con gimbal integrado', categoria: 'Cámara', marca: 'DJI', modelo: 'Osmo Pocket 3', numeroSerie: 'DJ2024015', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén B - Estante 3' },

    // Micrófonos (8)
    { codigo: 'MIC-001', nombre: 'Micrófono Inalámbrico Shure BLX24/SM58', descripcion: 'Sistema de micrófono inalámbrico profesional', categoria: 'Micrófono', marca: 'Shure', modelo: 'BLX24/SM58', numeroSerie: 'SH2024020', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 1' },
    { codigo: 'MIC-002', nombre: 'Micrófono de Solapa Rode SmartLav+', descripcion: 'Micrófono lavalier para grabaciones y presentaciones', categoria: 'Micrófono', marca: 'Rode', modelo: 'SmartLav+', numeroSerie: 'RD2024021', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 1' },
    { codigo: 'MIC-003', nombre: 'Micrófono Direccional Rode VideoMic Pro+', descripcion: 'Micrófono shotgun para video', categoria: 'Micrófono', marca: 'Rode', modelo: 'VideoMic Pro+', numeroSerie: 'RD2024022', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Prof. María Rodríguez' },
    { codigo: 'MIC-004', nombre: 'Sistema Dual Sennheiser EW 112P G4', descripcion: 'Sistema inalámbrico dual con 2 micrófonos', categoria: 'Micrófono', marca: 'Sennheiser', modelo: 'EW 112P G4', numeroSerie: 'SN2024023', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 2' },
    { codigo: 'MIC-005', nombre: 'Micrófono USB Blue Yeti', descripcion: 'Micrófono USB para podcasts y grabaciones', categoria: 'Micrófono', marca: 'Blue', modelo: 'Yeti', numeroSerie: 'BL2024024', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 2' },
    { codigo: 'MIC-006', nombre: 'Micrófono de Condensador Audio-Technica AT2020', descripcion: 'Micrófono de condensador para estudio', categoria: 'Micrófono', marca: 'Audio-Technica', modelo: 'AT2020', numeroSerie: 'AT2024025', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 3' },
    { codigo: 'MIC-007', nombre: 'Micrófono Solapa DJI Mic', descripcion: 'Micrófono inalámbrico compacto para móviles', categoria: 'Micrófono', marca: 'DJI', modelo: 'Mic', numeroSerie: 'DJ2024026', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén C - Estante 3' },
    { codigo: 'MIC-008', nombre: 'Headset Logitech H600', descripcion: 'Auriculares con micrófono inalámbricos', categoria: 'Micrófono', marca: 'Logitech', modelo: 'H600', numeroSerie: 'LG2024027', estado: EquipoStatus.BAJA, ubicacion: 'Almacén C - Bajas', observaciones: 'Batería defectuosa - dado de baja' },

    // Trípodes (6)
    { codigo: 'TRI-001', nombre: 'Trípode Manfrotto MK055XPRO3', descripcion: 'Trípode profesional con cabeza de bola', categoria: 'Trípode', marca: 'Manfrotto', modelo: 'MK055XPRO3', numeroSerie: 'MF2024030', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén D - Estante 1' },
    { codigo: 'TRI-002', nombre: 'Trípode Vanguard Alta Pro 263AB', descripcion: 'Trípode con columna central multi-ángulo', categoria: 'Trípode', marca: 'Vanguard', modelo: 'Alta Pro 263AB', numeroSerie: 'VG2024031', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén D - Estante 1' },
    { codigo: 'TRI-003', nombre: 'Trípode Peak Design Travel Tripod', descripcion: 'Trípode de viaje compacto de carbono', categoria: 'Trípode', marca: 'Peak Design', modelo: 'Travel Tripod', numeroSerie: 'PD2024032', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Eduardo Ramírez' },
    { codigo: 'TRI-004', nombre: 'Trípode Benro Mach3 TMA37C', descripcion: 'Trípode de carbono para carga pesada', categoria: 'Trípode', marca: 'Benro', modelo: 'Mach3 TMA37C', numeroSerie: 'BR2024033', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén D - Estante 2' },
    { codigo: 'TRI-005', nombre: 'Trípode para Proyector de Piso', descripcion: 'Soporte de piso ajustable para proyectores', categoria: 'Trípode', marca: 'Generic', modelo: 'TP-100', numeroSerie: 'GN2024034', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén D - Estante 2' },
    { codigo: 'TRI-006', nombre: 'Mini Trípode Joby GorillaPod 3K', descripcion: 'Trípode flexible para cámaras compactas', categoria: 'Trípode', marca: 'Joby', modelo: 'GorillaPod 3K', numeroSerie: 'JB2024035', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén D - Estante 3' },

    // Iluminación (5)
    { codigo: 'LUC-001', nombre: 'Kit de Iluminación LED Neewer 660', descripcion: 'Set de 2 paneles LED con trípodes', categoria: 'Iluminación', marca: 'Neewer', modelo: 'NL-660', numeroSerie: 'NW2024040', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén E - Estante 1' },
    { codigo: 'LUC-002', nombre: 'Panel LED Aputure Amaran 200x', descripcion: 'Panel LED bicolor de 200W', categoria: 'Iluminación', marca: 'Aputure', modelo: 'Amaran 200x', numeroSerie: 'AP2024041', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén E - Estante 1' },
    { codigo: 'LUC-003', nombre: 'Anillo LED Neewer 18"', descripcion: 'Ring light para video y fotografía', categoria: 'Iluminación', marca: 'Neewer', modelo: 'RL-18', numeroSerie: 'NW2024042', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Fernanda Castro' },
    { codigo: 'LUC-004', nombre: 'Foco LED Godox SL150W II', descripcion: 'Foco de video de 150W con control remoto', categoria: 'Iluminación', marca: 'Godox', modelo: 'SL150W II', numeroSerie: 'GX2024043', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén E - Estante 2' },
    { codigo: 'LUC-005', nombre: 'Kit Softbox Godox SD-606', descripcion: 'Kit de 6 softboxes con bombillas LED', categoria: 'Iluminación', marca: 'Godox', modelo: 'SD-606', numeroSerie: 'GX2024044', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén E - Estante 2' },

    // Audio/Altavoces (4)
    { codigo: 'AUD-001', nombre: 'Altavoz Bluetooth JBL PartyBox 310', descripcion: 'Altavoz portátil de 240W con luces', categoria: 'Audio', marca: 'JBL', modelo: 'PartyBox 310', numeroSerie: 'JB2024050', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén F - Estante 1' },
    { codigo: 'AUD-002', nombre: 'Sistema de PA Yamaha StagePas 400i', descripcion: 'Sistema de audio portátil de 400W', categoria: 'Audio', marca: 'Yamaha', modelo: 'StagePas 400i', numeroSerie: 'YM2024051', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén F - Estante 1' },
    { codigo: 'AUD-003', nombre: 'Altavoz Active Mackie Thump 15A', descripcion: 'Altavoz activo de 1300W', categoria: 'Audio', marca: 'Mackie', modelo: 'Thump 15A', numeroSerie: 'MK2024052', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén F - Estante 2' },
    { codigo: 'AUD-004', nombre: 'Audífonos Sony MDR-7506', descripcion: 'Audífonos profesionales para monitoreo', categoria: 'Audio', marca: 'Sony', modelo: 'MDR-7506', numeroSerie: 'SY2024053', estado: EquipoStatus.MANTENIMIENTO, ubicacion: 'Taller de Servicio', observaciones: 'Reposición de almohadillas' },

    // Pantallas (3)
    { codigo: 'PAN-001', nombre: 'Pantalla Portátil Elite Screens 100"', descripcion: 'Pantalla de proyección trípode', categoria: 'Pantalla', marca: 'Elite Screens', modelo: 'Manual B', numeroSerie: 'ES2024060', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén G - Estante 1' },
    { codigo: 'PAN-002', nombre: 'Pantalla Eléctrica Da-Lite 120"', descripcion: 'Pantalla motorizada para auditorio', categoria: 'Pantalla', marca: 'Da-Lite', modelo: 'Tensioned Electrol', numeroSerie: 'DL2024061', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Auditorio Principal' },
    { codigo: 'PAN-003', nombre: 'Pantalla Rápida Draper 84"', descripcion: 'Pantalla portátil de despliegue rápido', categoria: 'Pantalla', marca: 'Draper', modelo: 'Quickstand', numeroSerie: 'DR2024062', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén G - Estante 1' },

    // Computadoras (3)
    { codigo: 'NOT-001', nombre: 'Laptop HP Pavilion 15', descripcion: 'Laptop para presentaciones, i5, 16GB RAM', categoria: 'Computadora', marca: 'HP', modelo: 'Pavilion 15', numeroSerie: 'HP2024070', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén H - Estante 1' },
    { codigo: 'NOT-002', nombre: 'MacBook Air M2', descripcion: 'Laptop Apple para edición de video', categoria: 'Computadora', marca: 'Apple', modelo: 'MacBook Air M2', numeroSerie: 'AP2024071', estado: EquipoStatus.PRESTADO, ubicacion: 'Prestado a Prof. Roberto López' },
    { codigo: 'NOT-003', nombre: 'Laptop Dell Latitude 5540', descripcion: 'Laptop empresarial, i7, 32GB RAM', categoria: 'Computadora', marca: 'Dell', modelo: 'Latitude 5540', numeroSerie: 'DL2024072', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén H - Estante 1' },

    // Accesorios (5)
    { codigo: 'ACC-001', nombre: 'Kit Cables HDMI Variados', descripcion: 'Set de cables HDMI 2.0 de 1.5m, 3m y 5m', categoria: 'Accesorio', marca: 'Generic', modelo: 'HDMI-Kit', numeroSerie: 'GN2024080', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén I - Cajón 1' },
    { codigo: 'ACC-002', nombre: 'Switch HDMI 4K 5 Puertos', descripcion: 'Selector HDMI para múltiples dispositivos', categoria: 'Accesorio', marca: 'UGreen', modelo: 'CM492', numeroSerie: 'UG2024081', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén I - Cajón 1' },
    { codigo: 'ACC-003', nombre: 'Convertidor HDMI a VGA', descripcion: 'Adaptador para proyectores antiguos', categoria: 'Accesorio', marca: 'Generic', modelo: 'HDMI-VGA', numeroSerie: 'GN2024082', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén I - Cajón 2' },
    { codigo: 'ACC-004', nombre: 'Baterías Recargables AA (16 pzas)', descripcion: 'Set de baterías AA con cargador', categoria: 'Accesorio', marca: 'Eneloop', modelo: 'Pro AA', numeroSerie: 'EN2024083', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén I - Cajón 2' },
    { codigo: 'ACC-005', nombre: 'Tarjetas SD 64GB (5 pzas)', descripcion: 'Tarjetas de memoria para cámaras', categoria: 'Accesorio', marca: 'SanDisk', modelo: 'Extreme Pro', numeroSerie: 'SD2024084', estado: EquipoStatus.DISPONIBLE, ubicacion: 'Almacén I - Cajón 3' },
  ]

  const equipos: { id: string; codigo: string; nombre: string; categoria: string }[] = []
  for (const equipo of equiposData) {
    const created = await prisma.equipo.create({ data: equipo })
    equipos.push({ id: created.id, codigo: created.codigo, nombre: created.nombre, categoria: created.categoria })
  }

  console.log(`✅ ${equipos.length} equipos creados\n`)

  // ==========================================
  // CREAR SOLICITUDES
  // ==========================================
  console.log('📝 Creando solicitudes de préstamo...')

  const allUsers = [...profesores, ...estudiantes]
  let solicitudNum = 1

  // Función helper para crear solicitud
  const createSolicitud = async (
    usuarioId: string,
    equipoId: string,
    diasInicio: number,
    diasFin: number,
    estado: SolicitudStatus,
    motivo: string,
    aprobadoPorId?: string,
    observaciones?: string
  ) => {
    const fechaInicio = getRelativeDate(diasInicio)
    const fechaFin = getRelativeDate(diasFin)
    const fechaAprobacion = estado !== SolicitudStatus.PENDIENTE ? getRelativeDate(diasInicio - 1) : null

    return prisma.solicitud.create({
      data: {
        codigo: generateCodigo('SOL', solicitudNum++),
        usuarioId,
        equipoId,
        fechaInicio,
        fechaFin,
        estado,
        motivo,
        observaciones,
        aprobadoPorId,
        fechaAprobacion,
      },
    })
  }

  // Obtener IDs de equipos por estado
  const equiposPrestados = equipos.filter(e => 
    ['PROY-003', 'CAM-002', 'MIC-003', 'TRI-003', 'LUC-003', 'NOT-002'].includes(e.codigo)
  )
  const equiposDisponibles = equipos.filter(e => 
    !['PROY-003', 'CAM-002', 'MIC-003', 'TRI-003', 'LUC-003', 'NOT-002', 'PROY-006', 'MIC-008', 'AUD-004'].includes(e.codigo)
  )

  // ==========================================
  // SOLICITUDES DEVUELTAS (histórico - mes pasado)
  // ==========================================
  
  // Solicitudes completadas exitosamente
  await createSolicitud(
    profesores[0].id, // Juan Pérez
    equipos.find(e => e.codigo === 'PROY-001')!.id,
    -35, -30, // Hace 35-30 días
    SolicitudStatus.DEVUELTO,
    'Presentación de tesis de maestría',
    admin1.id,
    'Evento realizado en el auditorio principal'
  )

  await createSolicitud(
    estudiantes[0].id, // Ana González
    equipos.find(e => e.codigo === 'CAM-001')!.id,
    -28, -25,
    SolicitudStatus.DEVUELTO,
    'Grabación de proyecto final de cinematografía',
    admin1.id
  )

  await createSolicitud(
    profesores[1].id, // María Rodríguez
    equipos.find(e => e.codigo === 'LUC-001')!.id,
    -21, -19,
    SolicitudStatus.DEVUELTO,
    'Seminario de investigación departamental',
    admin2.id
  )

  await createSolicitud(
    estudiantes[2].id, // Diana Flores
    equipos.find(e => e.codigo === 'MIC-001')!.id,
    -18, -15,
    SolicitudStatus.DEVUELTO,
    'Conferencia estudiantil de ciencias',
    admin1.id
  )

  await createSolicitud(
    profesores[2].id, // Pedro Sánchez
    equipos.find(e => e.codigo === 'NOT-001')!.id,
    -14, -12,
    SolicitudStatus.DEVUELTO,
    'Taller de programación para estudiantes',
    admin1.id
  )

  await createSolicitud(
    estudiantes[3].id, // Eduardo Ramírez
    equipos.find(e => e.codigo === 'TRI-001')!.id,
    -10, -8,
    SolicitudStatus.DEVUELTO,
    'Sesión de fotografía para anuario',
    admin2.id
  )

  // Solicitudes rechazadas
  await createSolicitud(
    estudiantes[4].id, // Fernanda Castro
    equipos.find(e => e.codigo === 'PROY-002')!.id,
    -25, -22,
    SolicitudStatus.RECHAZADA,
    'Evento personal',
    admin1.id,
    'El motivo no corresponde a actividades académicas'
  )

  await createSolicitud(
    estudiantes[5].id, // Gabriel Morales
    equipos.find(e => e.codigo === 'AUD-001')!.id,
    -15, -14,
    SolicitudStatus.RECHAZADA,
    'Fiesta de cumpleaños',
    admin2.id,
    'Los equipos son exclusivamente para uso académico'
  )

  // ==========================================
  // SOLICITUDES ACTIVAS (prestamo actual)
  // ==========================================

  // ENTREGADO - Equipo actualmente en manos del usuario
  await createSolicitud(
    profesores[0].id, // Juan Pérez
    equipos.find(e => e.codigo === 'PROY-003')!.id,
    -3, 4, // Empezó hace 3 días, termina en 4 días
    SolicitudStatus.ENTREGADO,
    'Curso de actualización docente - Semana de capacitación',
    admin1.id,
    'Equipo entregado en el salón 301'
  )

  await createSolicitud(
    estudiantes[2].id, // Diana Flores
    equipos.find(e => e.codigo === 'CAM-002')!.id,
    -2, 5,
    SolicitudStatus.ENTREGADO,
    'Documental sobre sostenibilidad ambiental - Proyecto final',
    admin1.id
  )

  await createSolicitud(
    profesores[1].id, // María Rodríguez
    equipos.find(e => e.codigo === 'MIC-003')!.id,
    -1, 3,
    SolicitudStatus.ENTREGADO,
    'Grabación de podcast académico del departamento',
    admin2.id
  )

  await createSolicitud(
    estudiantes[3].id, // Eduardo Ramírez
    equipos.find(e => e.codigo === 'TRI-003')!.id,
    0, 2,
    SolicitudStatus.ENTREGADO,
    'Cobertura fotográfica del congreso estudiantil',
    admin1.id
  )

  await createSolicitud(
    estudiantes[4].id, // Fernanda Castro
    equipos.find(e => e.codigo === 'LUC-003')!.id,
    0, 1,
    SolicitudStatus.ENTREGADO,
    'Transmisión en vivo del evento de bienvenida',
    admin1.id
  )

  await createSolicitud(
    profesores[4].id, // Roberto López
    equipos.find(e => e.codigo === 'NOT-002')!.id,
    -5, 10,
    SolicitudStatus.ENTREGADO,
    'Investigación de campo - Trabajo de investigación académica',
    admin1.id,
    'Proyecto de investigación aprobado por el consejo académico'
  )

  // APROBADA - Listo para entregar
  await createSolicitud(
    estudiantes[0].id, // Ana González
    equipos.find(e => e.codigo === 'PROY-004')!.id,
    2, 5,
    SolicitudStatus.APROBADA,
    'Presentación de proyecto de grado',
    admin1.id
  )

  await createSolicitud(
    profesores[3].id, // Laura Martínez
    equipos.find(e => e.codigo === 'AUD-001')!.id,
    3, 4,
    SolicitudStatus.APROBADA,
    'Conferencia internacional de lingüística',
    admin2.id
  )

  // PENDIENTE - Esperando aprobación
  await createSolicitud(
    estudiantes[1].id, // Carlos Hernández
    equipos.find(e => e.codigo === 'CAM-003')!.id,
    5, 8,
    SolicitudStatus.PENDIENTE,
    'Grabación de video institucional para la facultad'
  )

  await createSolicitud(
    estudiantes[5].id, // Gabriel Morales
    equipos.find(e => e.codigo === 'PROY-005')!.id,
    4, 6,
    SolicitudStatus.PENDIENTE,
    'Defensa de tesis de licenciatura'
  )

  await createSolicitud(
    profesores[2].id, // Pedro Sánchez
    equipos.find(e => e.codigo === 'LUC-002')!.id,
    6, 7,
    SolicitudStatus.PENDIENTE,
    'Taller de fotografía para estudiantes de arte'
  )

  await createSolicitud(
    estudiantes[6].id, // Isabel Vargas
    equipos.find(e => e.codigo === 'MIC-004')!.id,
    7, 9,
    SolicitudStatus.PENDIENTE,
    'Entrevistas para proyecto de investigación social'
  )

  await createSolicitud(
    estudiantes[7].id, // Jorge Mendoza
    equipos.find(e => e.codigo === 'NOT-001')!.id,
    5, 7,
    SolicitudStatus.PENDIENTE,
    'Hackathon universitario - Competencia de programación'
  )

  // CANCELADA por el usuario
  await createSolicitud(
    estudiantes[1].id, // Carlos Hernández
    equipos.find(e => e.codigo === 'TRI-002')!.id,
    -8, -5,
    SolicitudStatus.CANCELADA,
    'Evento de fotografía',
    undefined,
    'Cancelado por el usuario - Evento pospuesto'
  )

  console.log(`✅ ${solicitudNum - 1} solicitudes creadas\n`)

  // ==========================================
  // CREAR DEVOLUCIONES
  // ==========================================
  console.log('📦 Creando registros de devolución...')

  // Obtener solicitudes DEVUELTAS
  const solicitudesDevueltas = await prisma.solicitud.findMany({
    where: { estado: SolicitudStatus.DEVUELTO },
  })

  const estadosEquipo = ['Bueno', 'Bueno', 'Bueno', 'Regular', 'Bueno', 'Bueno']
  const observacionesDevolucion = [
    'Todo en orden',
    'Equipo funcionando correctamente',
    'Sin novedades',
    'Pequeño rasguño en el cuerpo, funciona bien',
    'Devuelto a tiempo',
    'Excelente estado',
  ]

  for (let i = 0; i < solicitudesDevueltas.length; i++) {
    const sol = solicitudesDevueltas[i]
    const equipo = equipos.find(e => e.id === sol.equipoId)!
    
    await prisma.devolucion.create({
      data: {
        solicitudId: sol.id,
        equipoId: sol.equipoId,
        fechaDevolucion: getRelativeDate(-30 + i * 3), // Distribuir fechas
        estadoEquipo: estadosEquipo[i % estadosEquipo.length],
        observaciones: observacionesDevolucion[i % observacionesDevolucion.length],
        recibidoPorId: i % 2 === 0 ? admin1.id : admin2.id,
      },
    })
  }

  console.log(`✅ ${solicitudesDevueltas.length} devoluciones registradas\n`)

  // ==========================================
  // RESUMEN FINAL
  // ==========================================
  console.log('═════════════════════════════════════════════════')
  console.log('        🎉 SEED COMPLETADO EXITOSAMENTE 🎉')
  console.log('═════════════════════════════════════════════════\n')

  console.log('📊 RESUMEN DE DATOS:')
  console.log('─────────────────────────────────────')
  console.log(`👤 Usuarios:        ${await prisma.usuario.count()}`)
  console.log(`   - Administradores: 2`)
  console.log(`   - Directores:      1`)
  console.log(`   - Profesores:      ${profesores.length}`)
  console.log(`   - Estudiantes:     ${estudiantes.length}`)
  console.log(`📺 Equipos:        ${await prisma.equipo.count()}`)
  console.log(`📝 Solicitudes:    ${await prisma.solicitud.count()}`)
  console.log(`   - Devueltas:       ${solicitudesDevueltas.length}`)
  console.log(`   - Entregados:      ${await prisma.solicitud.count({ where: { estado: SolicitudStatus.ENTREGADO } })}`)
  console.log(`   - Aprobadas:       ${await prisma.solicitud.count({ where: { estado: SolicitudStatus.APROBADA } })}`)
  console.log(`   - Pendientes:      ${await prisma.solicitud.count({ where: { estado: SolicitudStatus.PENDIENTE } })}`)
  console.log(`   - Rechazadas:      ${await prisma.solicitud.count({ where: { estado: SolicitudStatus.RECHAZADA } })}`)
  console.log(`   - Canceladas:      ${await prisma.solicitud.count({ where: { estado: SolicitudStatus.CANCELADA } })}`)
  console.log(`📦 Devoluciones:   ${await prisma.devolucion.count()}`)
  console.log('─────────────────────────────────────\n')

  console.log('🔑 CREDENCIALES DE ACCESO:')
  console.log('─────────────────────────────────────')
  console.log('📧 TODOS LOS USUARIOS USAN LA MISMA CONTRASEÑA: password123')
  console.log('')
  console.log('👨‍💼 Administradores:')
  console.log('   admin@universidad.edu')
  console.log('   sofia.torres@universidad.edu')
  console.log('')
  console.log('👩‍💼 Director:')
  console.log('   director@universidad.edu')
  console.log('')
  console.log('👨‍🏫 Profesores:')
  profesores.forEach(p => console.log(`   ${p.email}`))
  console.log('')
  console.log('🎓 Estudiantes:')
  estudiantes.forEach(e => console.log(`   ${e.email}`))
  console.log('─────────────────────────────────────')
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
