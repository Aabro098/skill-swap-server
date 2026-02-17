const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const dotenv = require('dotenv');
const User = require('../src/models/User');

dotenv.config();

const skillsList = [
  'Python', 'JavaScript', 'Java', 'C++', 'React', 'Node.js', 
  'Flutter', 'MongoDB', 'SQL', 'Docker', 'AWS', 'Machine Learning',
  'Data Analysis', 'DSA', 'Flask', 'Django', 'Vue.js', 'TypeScript'
];

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/skill-swap');
    console.log('Connected to MongoDB');

    // Clear existing users (optional)
    // await User.deleteMany({});
    // console.log('Cleared existing users');

    // Generate synthetic users
    const users = [];
    for (let i = 0; i < 20; i++) {
      const randomSkills = faker.helpers.arrayElements(skillsList, { min: 2, max: 5 });
      const randomRequestedSkills = faker.helpers.arrayElements(
        skillsList.filter(skill => !randomSkills.includes(skill)),
        { min: 1, max: 3 }
      );

      users.push({
        name: faker.person.fullName(),
        email: faker.internet.email(),
        description: faker.lorem.paragraph(),
        profileurl: faker.image.avatar(),
        skills: randomSkills,
        requestedSkills: randomRequestedSkills,
        isProfileComplete: true,
        isPremiumUser: Math.random() > 0.7 // 30% premium users
      });
    }

    // Insert users into database
    const insertedUsers = await User.insertMany(users);
    console.log(`✓ Successfully inserted ${insertedUsers.length} synthetic users`);

    // Display sample users
    console.log('\nSample Users:');
    insertedUsers.slice(0, 3).forEach((user, idx) => {
      console.log(`\n${idx + 1}. ${user.name}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Skills: ${user.skills.join(', ')}`);
      console.log(`   Wants to Learn: ${user.requestedSkills.join(', ')}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
