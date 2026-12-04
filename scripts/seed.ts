import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db";

async function seed() {
  console.log("Seeding AbsentAlert initial database...");

  // 1. Password hashes
  const adminPasswordHash = await bcrypt.hash("admin@123", 10);
  const teacherPasswordHash = await bcrypt.hash("teacher@123", 10);
  const principalPasswordHash = await bcrypt.hash("principal@123", 10);

  // 2. Upsert or create Admin
  let admin = await db.orm.public.User.where({ email: "admin@gmail.com" }).first();
  if (!admin) {
    admin = await db.orm.public.User.create({
      email: "admin@gmail.com",
      name: "Admin",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    });
    console.log("Created admin user:", admin.email);
  } else {
    // Ensure password and name are updated
    await db.orm.public.User.where({ id: admin.id }).update({
      name: "Admin",
      passwordHash: adminPasswordHash,
    });
    console.log("Updated admin user:", admin.email);
  }

  // 3. Upsert or create Teacher
  let teacher = await db.orm.public.User.where({ email: "teacher@gmail.com" }).first();
  if (!teacher) {
    teacher = await db.orm.public.User.create({
      email: "teacher@gmail.com",
      name: "Teacher Abebe",
      passwordHash: teacherPasswordHash,
      role: "TEACHER",
    });
    console.log("Created teacher user:", teacher.email);
  } else {
    await db.orm.public.User.where({ id: teacher.id }).update({
      name: "Teacher Abebe",
      passwordHash: teacherPasswordHash,
    });
    console.log("Updated teacher user:", teacher.email);
  }

  // 3b. Upsert or create Principal (read-only)
  let principal = await db.orm.public.User.where({ email: "principal@gmail.com" }).first();
  if (!principal) {
    principal = await db.orm.public.User.create({
      email: "principal@gmail.com",
      name: "Principal Selam",
      passwordHash: principalPasswordHash,
      role: "PRINCIPAL",
      isActive: true,
    });
    console.log("Created principal user:", principal.email);
  }

  // 4. Create Class ("Class 7 B")
  let cls = await db.orm.public.Class.where({ name: "Class 7 B" }).first();
  if (!cls) {
    cls = await db.orm.public.Class.create({
      name: "Class 7 B",
      academicYear: "2025-2026",
    });
    console.log("Created class:", cls.name);
  } else {
    console.log("Class already exists:", cls.name);
  }

  // 5. Link Teacher to Class
  const teacherClass = await db.orm.public.TeacherClass.where({
    userId: teacher.id,
    classId: cls.id,
  }).first();

  if (!teacherClass) {
    await db.orm.public.TeacherClass.create({
      userId: teacher.id,
      classId: cls.id,
    });
    console.log(`Linked teacher ${teacher.name} to ${cls.name}`);
  } else {
    console.log(`Teacher already linked to ${cls.name}`);
  }

  // 6. Create 20 fake students and guardians with E.164 Ethiopian phone numbers
  const sampleStudents = [
    { name: "Almaz Kebede", adm: "ADM-001", guardian: "Kebede Tessema", phone: "+251911000001" },
    { name: "Dawit Haile", adm: "ADM-002", guardian: "Haile Wolde", phone: "+251911000002" },
    { name: "Sara Mohammed", adm: "ADM-003", guardian: "Mohammed Ali", phone: "+251911000003" },
    { name: "Yared Bekele", adm: "ADM-004", guardian: "Bekele Megersa", phone: "+251911000004" },
    { name: "Hanna Girma", adm: "ADM-005", guardian: "Girma Assefa", phone: "+251911000005" },
    { name: "Bereket Tadesse", adm: "ADM-006", guardian: "Tadesse Alemu", phone: "+251911000006" },
    { name: "Mekdes Desta", adm: "ADM-007", guardian: "Desta Worku", phone: "+251911000007" },
    { name: "Nahom Tesfaye", adm: "ADM-008", guardian: "Tesfaye Hailu", phone: "+251911000008" },
    { name: "Tigist Solomon", adm: "ADM-009", guardian: "Solomon Lemma", phone: "+251911000009" },
    { name: "Elias Mekonnen", adm: "ADM-010", guardian: "Mekonnen Abebe", phone: "+251911000010" },
    { name: "Rahel Getachew", adm: "ADM-011", guardian: "Getachew Kassahun", phone: "+251711000011" },
    { name: "Samuel Fekadu", adm: "ADM-012", guardian: "FekaduNegash", phone: "+251711000012" },
    { name: "Bethel Asfaw", adm: "ADM-013", guardian: "Asfaw Demissie", phone: "+251711000013" },
    { name: "Kaleb Yilma", adm: "ADM-014", guardian: "Yilma Gebre", phone: "+251711000014" },
    { name: "Ruth Belay", adm: "ADM-015", guardian: "Belay Zeleke", phone: "+251711000015" },
    { name: "Yonatan Berhanu", adm: "ADM-016", guardian: "Berhanu Mulugeta", phone: "+251911000016" },
    { name: "Selamawit Kifle", adm: "ADM-017", guardian: "Kifle Tsegaye", phone: "+251911000017" },
    { name: "Abel Workneh", adm: "ADM-018", guardian: "Workneh Ayele", phone: "+251911000018" },
    { name: "Meron Shiferaw", adm: "ADM-019", guardian: "Shiferaw Dagnachew", phone: "+251911000019" },
    { name: "Binyam Fisseha", adm: "ADM-020", guardian: "Fisseha Mengistu", phone: "+251911000020" },
  ];

  for (const s of sampleStudents) {
    let student = await db.orm.public.Student.where({ admissionNo: s.adm }).first();
    if (!student) {
      student = await db.orm.public.Student.create({
        fullName: s.name,
        admissionNo: s.adm,
        classId: cls.id,
        active: true,
      });

      await db.orm.public.Guardian.create({
        studentId: student.id,
        name: s.guardian,
        phone: s.phone,
        isPrimary: true,
      });
      console.log(`Created student ${s.name} (${s.adm}) with guardian ${s.guardian}`);
    }
  }

  console.log("Database seeding completed successfully!");
  await db.close();
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
