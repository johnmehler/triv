import type { TriviaQuestion } from './types';

export const STANDARD_QUESTION_BANK: TriviaQuestion[] = [
	// ---------- Science ----------
	{ id: 'sci-1', category: 'Science', question: 'What is the chemical symbol for gold?', choices: ['Ag', 'Au', 'Gd', 'Go'], answer: 1, fact: 'Au comes from aurum, the Latin word for gold.', difficulty: 'standard' },
	{ id: 'sci-2', category: 'Science', question: 'Which planet is known as the Red Planet?', choices: ['Venus', 'Mars', 'Jupiter', 'Mercury'], answer: 1, fact: 'Mars looks red because of iron oxide — rust — on its surface.', difficulty: 'standard' },
	{ id: 'sci-3', category: 'Science', question: 'Roughly how fast does light travel in a vacuum?', choices: ['300 km/s', '3,000 km/s', '300,000 km/s', '3,000,000 km/s'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-4', category: 'Science', question: 'What is the chemical formula for water?', choices: ['CO₂', 'H₂O₂', 'H₂O', 'O₂'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-5', category: 'Science', question: 'Which organelle is known as the powerhouse of the cell?', choices: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi apparatus'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-6', category: 'Science', question: 'Which is the largest planet in our solar system?', choices: ['Saturn', 'Neptune', 'Jupiter', 'Uranus'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-7', category: 'Science', question: 'What is the pH of pure water at 25°C?', choices: ['0', '5', '7', '14'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-8', category: 'Science', question: 'Which element has atomic number 1?', choices: ['Helium', 'Oxygen', 'Hydrogen', 'Carbon'], answer: 2, difficulty: 'standard' },
	{ id: 'sci-9', category: 'Science', question: 'Which blood cells carry oxygen through the body?', choices: ['White blood cells', 'Platelets', 'Plasma cells', 'Red blood cells'], answer: 3, difficulty: 'standard' },
	{ id: 'sci-10', category: 'Science', question: 'How many bones are in the adult human body?', choices: ['186', '206', '226', '256'], answer: 1, fact: 'Babies are born with about 300 bones that fuse as they grow.', difficulty: 'standard' },

	// ---------- History ----------
	{ id: 'his-1', category: 'History', question: 'In what year did humans first walk on the Moon?', choices: ['1959', '1969', '1972', '1975'], answer: 1, difficulty: 'standard' },
	{ id: 'his-2', category: 'History', question: 'The Berlin Wall fell in which year?', choices: ['1979', '1985', '1989', '1991'], answer: 2, difficulty: 'standard' },
	{ id: 'his-3', category: 'History', question: 'World War I began in which year?', choices: ['1914', '1917', '1939', '1941'], answer: 0, difficulty: 'standard' },
	{ id: 'his-4', category: 'History', question: 'Who was the first President of the United States?', choices: ['Thomas Jefferson', 'John Adams', 'George Washington', 'Benjamin Franklin'], answer: 2, difficulty: 'standard' },
	{ id: 'his-5', category: 'History', question: 'Ancient Egyptians wrote using which script?', choices: ['Cuneiform', 'Hieroglyphs', 'Sanskrit', 'Linear B'], answer: 1, difficulty: 'standard' },
	{ id: 'his-6', category: 'History', question: 'In what year did the Titanic sink?', choices: ['1905', '1912', '1918', '1923'], answer: 1, difficulty: 'standard' },
	{ id: 'his-7', category: 'History', question: 'The Renaissance began in which European country?', choices: ['France', 'England', 'Spain', 'Italy'], answer: 3, difficulty: 'standard' },
	{ id: 'his-8', category: 'History', question: 'The American Civil War began in which year?', choices: ['1855', '1861', '1865', '1869'], answer: 1, difficulty: 'standard' },
	{ id: 'his-9', category: 'History', question: 'Who was the first human to travel into space?', choices: ['Alan Shepard', 'Yuri Gagarin', 'Neil Armstrong', 'Buzz Aldrin'], answer: 1, difficulty: 'standard' },
	{ id: 'his-10', category: 'History', question: 'The Magna Carta was signed in which year?', choices: ['1066', '1215', '1348', '1485'], answer: 1, fact: 'King John sealed it at Runnymede in 1215.', difficulty: 'standard' },

	// ---------- Geography ----------
	{ id: 'geo-1', category: 'Geography', question: 'Which is the largest ocean on Earth?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3, difficulty: 'standard' },
	{ id: 'geo-2', category: 'Geography', question: 'What is the capital of Japan?', choices: ['Kyoto', 'Osaka', 'Tokyo', 'Seoul'], answer: 2, difficulty: 'standard' },
	{ id: 'geo-3', category: 'Geography', question: 'What is the capital of Australia?', choices: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2, fact: 'Canberra was purpose-built as a compromise between Sydney and Melbourne.', difficulty: 'standard' },
	{ id: 'geo-4', category: 'Geography', question: 'The Sahara Desert is located on which continent?', choices: ['Asia', 'Africa', 'Australia', 'South America'], answer: 1, difficulty: 'standard' },
	{ id: 'geo-5', category: 'Geography', question: 'Mount Everest sits in which mountain range?', choices: ['The Andes', 'The Alps', 'The Rockies', 'The Himalayas'], answer: 3, difficulty: 'standard' },
	{ id: 'geo-6', category: 'Geography', question: 'Which is the largest country in the world by area?', choices: ['Canada', 'Russia', 'China', 'United States'], answer: 1, difficulty: 'standard' },
	{ id: 'geo-7', category: 'Geography', question: 'What is the capital of Canada?', choices: ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], answer: 1, difficulty: 'standard' },
	{ id: 'geo-8', category: 'Geography', question: 'Most of the Amazon rainforest lies within which country?', choices: ['Peru', 'Colombia', 'Brazil', 'Argentina'], answer: 2, difficulty: 'standard' },
	{ id: 'geo-9', category: 'Geography', question: 'Which country has the largest population in the world?', choices: ['China', 'United States', 'India', 'Indonesia'], answer: 2, fact: 'India passed China as the most populous country in 2023.', difficulty: 'standard' },
	{ id: 'geo-10', category: 'Geography', question: 'Which strait separates Europe from Africa?', choices: ['Strait of Hormuz', 'Strait of Gibraltar', 'Bosporus', 'Dover'], answer: 1, difficulty: 'standard' },

	// ---------- Sports ----------
	{ id: 'spo-1', category: 'Sports', question: 'How many rings appear on the Olympic flag?', choices: ['4', '5', '6', '7'], answer: 1, difficulty: 'standard' },
	{ id: 'spo-2', category: 'Sports', question: 'The FIFA World Cup is held every how many years?', choices: ['2', '3', '4', '5'], answer: 2, difficulty: 'standard' },
	{ id: 'spo-3', category: 'Sports', question: 'How many Grand Slam tournaments are there in tennis?', choices: ['3', '4', '5', '6'], answer: 1, difficulty: 'standard' },
	{ id: 'spo-4', category: 'Sports', question: 'How many players does each basketball team put on the court?', choices: ['4', '5', '6', '7'], answer: 1, difficulty: 'standard' },
	{ id: 'spo-5', category: 'Sports', question: 'Modern football (soccer) rules were first codified in which country?', choices: ['Brazil', 'Germany', 'England', 'Argentina'], answer: 2, difficulty: 'standard' },
	{ id: 'spo-6', category: 'Sports', question: 'What is the official marathon distance?', choices: ['40.0 km', '42.2 km', '45.0 km', '50.0 km'], answer: 1, fact: '42.195 km traces back to the 1908 London Olympics course.', difficulty: 'standard' },
	{ id: 'spo-7', category: 'Sports', question: 'The Tour de France is a race in which sport?', choices: ['Motor racing', 'Cycling', 'Running', 'Sailing'], answer: 1, difficulty: 'standard' },
	{ id: 'spo-8', category: 'Sports', question: 'Which sport uses a shuttlecock?', choices: ['Tennis', 'Squash', 'Badminton', 'Table tennis'], answer: 2, difficulty: 'standard' },
	{ id: 'spo-9', category: 'Sports', question: 'How many holes are played in a standard round of golf?', choices: ['9', '12', '18', '24'], answer: 2, difficulty: 'standard' },
	{ id: 'spo-10', category: 'Sports', question: 'The Super Bowl is the championship of which sport?', choices: ['Baseball', 'Basketball', 'Hockey', 'American football'], answer: 3, difficulty: 'standard' },

	// ---------- Movies & TV ----------
	{ id: 'mov-1', category: 'Movies & TV', question: '"May the Force be with you" is from which franchise?', choices: ['Star Trek', 'Star Wars', 'Guardians of the Galaxy', 'Dune'], answer: 1, difficulty: 'standard' },
	{ id: 'mov-2', category: 'Movies & TV', question: 'Which film is the highest-grossing of all time?', choices: ['Titanic', 'Avengers: Endgame', 'Avatar', 'Star Wars: The Force Awakens'], answer: 2, difficulty: 'standard' },
	{ id: 'mov-3', category: 'Movies & TV', question: 'Who directed both Jaws and E.T.?', choices: ['George Lucas', 'James Cameron', 'Steven Spielberg', 'Ridley Scott'], answer: 2, difficulty: 'standard' },
	{ id: 'mov-4', category: 'Movies & TV', question: '"I\'ll be back" is the famous line from which film?', choices: ['Predator', 'The Terminator', 'Commando', 'Total Recall'], answer: 1, difficulty: 'standard' },
	{ id: 'mov-5', category: 'Movies & TV', question: 'The TV show Friends is set in which city?', choices: ['Los Angeles', 'Chicago', 'Boston', 'New York'], answer: 3, difficulty: 'standard' },
	{ id: 'mov-6', category: 'Movies & TV', question: '"Winter is coming" is the motto of which fictional house?', choices: ['House Lannister', 'House Stark', 'House Targaryen', 'House Baratheon'], answer: 1, fact: 'The Stark words: "Winter is coming."', difficulty: 'standard' },
	{ id: 'mov-7', category: 'Movies & TV', question: 'Which actor played Iron Man in the Marvel films?', choices: ['Chris Evans', 'Robert Downey Jr.', 'Mark Ruffalo', 'Chris Hemsworth'], answer: 1, difficulty: 'standard' },
	{ id: 'mov-8', category: 'Movies & TV', question: 'Toy Story was produced by which studio?', choices: ['DreamWorks', 'Pixar', 'Illumination', 'Blue Sky'], answer: 1, difficulty: 'standard' },
	{ id: 'mov-9', category: 'Movies & TV', question: '"Here\'s looking at you, kid" is from which film?', choices: ['The Maltese Falcon', 'Casablanca', 'Gone with the Wind', 'Citizen Kane'], answer: 1, difficulty: 'standard' },
	{ id: 'mov-10', category: 'Movies & TV', question: '"You complete me" is a famous line from which film?', choices: ['Jerry Maguire', 'As Good as It Gets', 'The Notebook', 'Pretty Woman'], answer: 0, difficulty: 'standard' },

	// ---------- Music ----------
	{ id: 'mus-1', category: 'Music', question: 'The Beatles formed in which English city?', choices: ['London', 'Manchester', 'Liverpool', 'Birmingham'], answer: 2, difficulty: 'standard' },
	{ id: 'mus-2', category: 'Music', question: 'Michael Jackson is known by which nickname?', choices: ['The Boss', 'The King of Pop', 'The Prince of Pop', 'The Gloved One'], answer: 1, difficulty: 'standard' },
	{ id: 'mus-3', category: 'Music', question: 'How many keys does a standard piano have?', choices: ['76', '82', '88', '96'], answer: 2, difficulty: 'standard' },
	{ id: 'mus-4', category: 'Music', question: 'Elvis Presley is known by which nickname?', choices: ['The Boss', 'The King', 'The Crooner', 'The Chairman'], answer: 1, difficulty: 'standard' },
	{ id: 'mus-5', category: 'Music', question: 'Who was the lead singer of Queen?', choices: ['Brian May', 'Roger Taylor', 'John Deacon', 'Freddie Mercury'], answer: 3, difficulty: 'standard' },
	{ id: 'mus-6', category: 'Music', question: 'In music, what does BPM stand for?', choices: ['Beats Per Measure', 'Beats Per Minute', 'Bars Per Measure', 'Beats Per Melody'], answer: 1, difficulty: 'standard' },
	{ id: 'mus-7', category: 'Music', question: 'The Woodstock music festival took place in which year?', choices: ['1967', '1969', '1971', '1973'], answer: 1, difficulty: 'standard' },
	{ id: 'mus-8', category: 'Music', question: '"Hotel California" was recorded by which band?', choices: ['The Eagles', 'Fleetwood Mac', 'The Doors', 'Lynyrd Skynyrd'], answer: 0, difficulty: 'standard' },
	{ id: 'mus-9', category: 'Music', question: 'Reggae music originated in which country?', choices: ['Brazil', 'Jamaica', 'Cuba', 'South Africa'], answer: 1, difficulty: 'standard' },
	{ id: 'mus-10', category: 'Music', question: 'Beethoven composed much of his greatest work after losing what?', choices: ['His sight', 'His hearing', 'His voice', 'The use of his hands'], answer: 1, difficulty: 'standard' },

	// ---------- Technology ----------
	{ id: 'tec-1', category: 'Technology', question: 'Who invented the World Wide Web?', choices: ['Bill Gates', 'Steve Jobs', 'Tim Berners-Lee', 'Alan Turing'], answer: 2, fact: 'Berners-Lee proposed it at CERN in 1989.', difficulty: 'standard' },
	{ id: 'tec-2', category: 'Technology', question: 'What does HTML stand for?', choices: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Language', 'Hyperlinks and Text Markup Language'], answer: 0, difficulty: 'standard' },
	{ id: 'tec-3', category: 'Technology', question: 'How many bits are in one byte?', choices: ['4', '8', '16', '32'], answer: 1, difficulty: 'standard' },
	{ id: 'tec-4', category: 'Technology', question: 'The first "computer bug" was literally what?', choices: ['A software virus', 'A moth', 'A broken transistor', 'A loose wire'], answer: 1, fact: 'Found taped into a logbook at Harvard in 1947.', difficulty: 'standard' },
	{ id: 'tec-5', category: 'Technology', question: 'JavaScript was famously created in about how many days?', choices: ['10 days', '10 weeks', '10 months', '1 year'], answer: 0, fact: 'Brendan Eich built the first version in about 10 days in 1995.', difficulty: 'standard' },
	{ id: 'tec-6', category: 'Technology', question: 'In what year was the first iPhone released?', choices: ['2005', '2007', '2009', '2010'], answer: 1, difficulty: 'standard' },
	{ id: 'tec-7', category: 'Technology', question: 'What does CPU stand for?', choices: ['Central Processing Unit', 'Computer Personal Unit', 'Core Processing Utility', 'Central Program Utility'], answer: 0, difficulty: 'standard' },
	{ id: 'tec-8', category: 'Technology', question: 'Which company develops the Windows operating system?', choices: ['Apple', 'IBM', 'Microsoft', 'Intel'], answer: 2, difficulty: 'standard' },
	{ id: 'tec-9', category: 'Technology', question: 'What does GPS stand for?', choices: ['Global Positioning System', 'General Positioning Service', 'Geographic Pointing System', 'Global Parcel Service'], answer: 0, difficulty: 'standard' },
	{ id: 'tec-10', category: 'Technology', question: 'Ada Lovelace is considered the first person to do what?', choices: ['Build a computer', 'Write a computer program', 'Invent the transistor', 'Design a microchip'], answer: 1, difficulty: 'standard' },

	// ---------- Literature ----------
	{ id: 'lit-1', category: 'Literature', question: '"To be or not to be" is a soliloquy from which Shakespeare play?', choices: ['Macbeth', 'Hamlet', 'Othello', 'King Lear'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-2', category: 'Literature', question: 'Who wrote both 1984 and Animal Farm?', choices: ['Aldous Huxley', 'George Orwell', 'Ray Bradbury', 'Franz Kafka'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-3', category: 'Literature', question: 'Who wrote the Harry Potter series?', choices: ['J.R.R. Tolkien', 'J.K. Rowling', 'C.S. Lewis', 'Roald Dahl'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-4', category: 'Literature', question: '"It was the best of times, it was the worst of times" opens which novel?', choices: ['Great Expectations', 'A Tale of Two Cities', 'Oliver Twist', 'David Copperfield'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-5', category: 'Literature', question: 'Who wrote Moby-Dick?', choices: ['Nathaniel Hawthorne', 'Herman Melville', 'Walt Whitman', 'Edgar Allan Poe'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-6', category: 'Literature', question: 'Don Quixote was written by which author?', choices: ['Lope de Vega', 'Miguel de Cervantes', 'Pablo Neruda', 'Gabriel García Márquez'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-7', category: 'Literature', question: 'Who wrote the poem "The Raven"?', choices: ['Edgar Allan Poe', 'Emily Dickinson', 'Walt Whitman', 'Robert Frost'], answer: 0, difficulty: 'standard' },
	{ id: 'lit-8', category: 'Literature', question: 'The Great Gatsby was written by which author?', choices: ['Ernest Hemingway', 'F. Scott Fitzgerald', 'John Steinbeck', 'William Faulkner'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-9', category: 'Literature', question: 'Sherlock Holmes was created by which author?', choices: ['Agatha Christie', 'Arthur Conan Doyle', 'G.K. Chesterton', 'Edgar Rice Burroughs'], answer: 1, difficulty: 'standard' },
	{ id: 'lit-10', category: 'Literature', question: 'Jane Austen is best known for writing which novel?', choices: ['Emma', 'Pride and Prejudice', 'Persuasion', 'Sense and Sensibility'], answer: 1, difficulty: 'standard' }
];

export const HARD_QUESTION_BANK: TriviaQuestion[] = [
	// ---------- Science (Hard) ----------
	{ id: 'h-sci-1', category: 'Science', question: 'Which element has the highest melting point of any pure metal?', choices: ['Osmium', 'Tungsten', 'Rhenium', 'Tantalum'], answer: 1, fact: 'Tungsten melts at 3,422 °C, making it ideal for incandescent filaments.', difficulty: 'hard' },
	{ id: 'h-sci-2', category: 'Science', question: 'What is the only planet in our solar system whose rotation period is longer than its orbital year?', choices: ['Mercury', 'Venus', 'Mars', 'Uranus'], answer: 1, fact: 'A sidereal day on Venus lasts 243 Earth days, while its year is 224.7 days.', difficulty: 'hard' },
	{ id: 'h-sci-3', category: 'Science', question: 'In particle physics, which boson mediates the strong nuclear force between quarks?', choices: ['Photon', 'W boson', 'Gluon', 'Graviton'], answer: 2, fact: 'Gluons bind quarks together inside protons and neutrons.', difficulty: 'hard' },
	{ id: 'h-sci-4', category: 'Science', question: 'What blood-clotting enzyme converts soluble fibrinogen into insoluble fibrin strands?', choices: ['Pepsin', 'Thrombin', 'Amylase', 'Renin'], answer: 1, fact: 'Thrombin cleaves fibrinogen to form the meshwork of a blood clot.', difficulty: 'hard' },
	{ id: 'h-sci-5', category: 'Science', question: 'Which subatomic particle was predicted by Paul Dirac in 1928 and discovered in cosmic rays in 1932?', choices: ['Neutron', 'Positron', 'Muon', 'Neutrino'], answer: 1, fact: 'Carl Anderson discovered the positron, the electron\'s antimatter counterpart.', difficulty: 'hard' },
	{ id: 'h-sci-6', category: 'Science', question: 'Approximately how long does light take to travel from the Sun to Earth (1 astronomical unit)?', choices: ['2 minutes 10 seconds', '5 minutes 40 seconds', '8 minutes 20 seconds', '14 minutes 50 seconds'], answer: 2, fact: 'Sunlight takes about 499 seconds — roughly 8 minutes and 20 seconds — to reach Earth.', difficulty: 'hard' },
	{ id: 'h-sci-7', category: 'Science', question: 'Which moon of Saturn has a thick nitrogen-rich atmosphere and liquid methane lakes?', choices: ['Enceladus', 'Titan', 'Rhea', 'Iapetus'], answer: 1, fact: 'Titan is the only known moon with a dense atmosphere and stable surface liquids.', difficulty: 'hard' },
	{ id: 'h-sci-8', category: 'Science', question: 'Which law of thermodynamics states that the entropy of a perfect crystal approaches zero at absolute zero?', choices: ['Zeroth law', 'First law', 'Second law', 'Third law'], answer: 3, fact: 'Formulated by Walther Nernst, the Third Law defines the entropy floor at 0 K.', difficulty: 'hard' },

	// ---------- History (Hard) ----------
	{ id: 'h-his-1', category: 'History', question: 'Which 1648 treaties ended the Thirty Years\' War in Europe?', choices: ['Treaty of Utrecht', 'Peace of Westphalia', 'Treaty of Tordesillas', 'Peace of Augsburg'], answer: 1, fact: 'Signed in Münster and Osnabrück, the Peace of Westphalia reshaped European sovereignty.', difficulty: 'hard' },
	{ id: 'h-his-2', category: 'History', question: 'Who served as the chief architect of the Meiji Restoration\'s Iwakura Mission before becoming Japan\'s first Prime Minister?', choices: ['Saigō Takamori', 'Itō Hirobumi', 'Ōkubo Toshimichi', 'Tokugawa Yoshinobu'], answer: 1, fact: 'Itō Hirobumi drafted the Meiji Constitution and became Prime Minister in 1885.', difficulty: 'hard' },
	{ id: 'h-his-3', category: 'History', question: 'In which city was the Archduke Franz Ferdinand assassinated on June 28, 1914?', choices: ['Belgrade', 'Sarajevo', 'Vienna', 'Zagreb'], answer: 1, fact: 'Gavrilo Princip shot Franz Ferdinand and Sophie Chotek in Sarajevo.', difficulty: 'hard' },
	{ id: 'h-his-4', category: 'History', question: 'Which ancient library was headed by Eratosthenes when he calculated Earth\'s circumference?', choices: ['Library of Pergamum', 'Library of Ashurbanipal', 'Library of Alexandria', 'Library of Celsus'], answer: 2, fact: 'Eratosthenes served as chief librarian at Alexandria in the 3rd century BCE.', difficulty: 'hard' },
	{ id: 'h-his-5', category: 'History', question: 'What 1494 agreement divided newly encountered lands outside Europe between Spain and Portugal?', choices: ['Treaty of Zaragoza', 'Treaty of Tordesillas', 'Treaty of Madrid', 'Treaty of Lisbon'], answer: 1, fact: 'It drew a meridian 370 leagues west of the Cape Verde islands.', difficulty: 'hard' },
	{ id: 'h-his-6', category: 'History', question: 'Which Byzantine Emperor commissioned the monumental codification of Roman law known as the Corpus Juris Civilis?', choices: ['Constantine the Great', 'Heraclius', 'Justinian I', 'Basil II'], answer: 2, fact: 'Issued under Justinian I in 529–534 CE, it underpins much of modern civil law.', difficulty: 'hard' },
	{ id: 'h-his-7', category: 'History', question: 'Which Mali ruler\'s 1324 pilgrimage to Mecca famously depressed gold prices in Cairo for a decade?', choices: ['Sundiata Keita', 'Mansa Musa', 'Askia Muhammad', 'Sonni Ali'], answer: 1, fact: 'Mansa Musa\'s lavish caravan distributed so much gold in Cairo that its value fell.', difficulty: 'hard' },
	{ id: 'h-his-8', category: 'History', question: 'In what year did the Battle of Hastings take place?', choices: ['1016', '1042', '1066', '1099'], answer: 2, fact: 'William of Normandy defeated King Harold II on October 14, 1066.', difficulty: 'hard' },

	// ---------- Geography (Hard) ----------
	{ id: 'h-geo-1', category: 'Geography', question: 'Which is the only doubly landlocked country in Europe (requiring crossing at least two borders to reach an ocean)?', choices: ['Andorra', 'Liechtenstein', 'Luxembourg', 'San Marino'], answer: 1, fact: 'Liechtenstein borders only Switzerland and Austria, both of which are landlocked.', difficulty: 'hard' },
	{ id: 'h-geo-2', category: 'Geography', question: 'Which African country has three official capitals: administrative, legislative, and judicial?', choices: ['Nigeria', 'Tanzania', 'South Africa', 'Morocco'], answer: 2, fact: 'Pretoria (executive), Cape Town (legislative), and Bloemfontein (judicial).', difficulty: 'hard' },
	{ id: 'h-geo-3', category: 'Geography', question: 'Lake Baikal, the world\'s deepest freshwater lake, lies in which region?', choices: ['Mongolia', 'Siberia, Russia', 'Kazakhstan', 'Northern China'], answer: 1, fact: 'Baikal reaches 1,642 meters deep and holds about a fifth of Earth\'s unfrozen surface fresh water.', difficulty: 'hard' },
	{ id: 'h-geo-4', category: 'Geography', question: 'Which sovereign nation spans the most time zones when including its overseas territories?', choices: ['Russia', 'United States', 'France', 'United Kingdom'], answer: 2, fact: 'France spans 12 time zones thanks to departments and territories across the globe.', difficulty: 'hard' },
	{ id: 'h-geo-5', category: 'Geography', question: 'What is the world\'s highest navigable lake?', choices: ['Lake Como', 'Lake Titicaca', 'Lake Tahoe', 'Lake Van'], answer: 1, fact: 'Lake Titicaca sits at 3,812 meters on the border of Peru and Bolivia.', difficulty: 'hard' },
	{ id: 'h-geo-6', category: 'Geography', question: 'Which strait connects the Persian Gulf to the Gulf of Oman?', choices: ['Bab-el-Mandeb', 'Strait of Malacca', 'Strait of Hormuz', 'Dardanelles'], answer: 2, fact: 'Roughly a fifth of the world\'s petroleum passes through the Strait of Hormuz.', difficulty: 'hard' },
	{ id: 'h-geo-7', category: 'Geography', question: 'Which South American country is the only one with coastlines on both the Pacific Ocean and the Caribbean Sea?', choices: ['Ecuador', 'Venezuela', 'Colombia', 'Peru'], answer: 2, fact: 'Colombia meets the Caribbean to its north and the Pacific to its west.', difficulty: 'hard' },
	{ id: 'h-geo-8', category: 'Geography', question: 'What is the capital city of Kazakhstan (renamed back in 2022)?', choices: ['Almaty', 'Astana', 'Shymkent', 'Bishkek'], answer: 1, fact: 'Briefly named Nur-Sultan (2019–2022), it returned to Astana in September 2022.', difficulty: 'hard' },

	// ---------- Literature (Hard) ----------
	{ id: 'h-lit-1', category: 'Literature', question: 'In Herman Melville\'s Moby-Dick, what is the name of the whaling ship captained by Ahab?', choices: ['The Hispaniola', 'The Pequod', 'The Rachel', 'The Nostromo'], answer: 1, fact: 'Ishmael sails aboard the Pequod out of Nantucket.', difficulty: 'hard' },
	{ id: 'h-lit-2', category: 'Literature', question: 'Which 1922 modernist novel takes place entirely on a single day, June 16, 1904, in Dublin?', choices: ['Mrs Dalloway', 'Ulysses', 'A Portrait of the Artist as a Young Man', 'Dubliners'], answer: 1, fact: 'James Joyce\'s Ulysses follows Leopold Bloom and Stephen Dedalus on "Bloomsday."', difficulty: 'hard' },
	{ id: 'h-lit-3', category: 'Literature', question: 'Who wrote the 1967 magical-realist novel One Hundred Years of Solitude?', choices: ['Jorge Luis Borges', 'Mario Vargas Llosa', 'Gabriel García Márquez', 'Julio Cortázar'], answer: 2, fact: 'It chronicles seven generations of the Buendía family in Macondo.', difficulty: 'hard' },
	{ id: 'h-lit-4', category: 'Literature', question: 'Which poet wrote the line "April is the cruellest month, breeding lilacs out of the dead land"?', choices: ['W.B. Yeats', 'T.S. Eliot', 'Ezra Pound', 'Wallace Stevens'], answer: 1, fact: 'It opens T.S. Eliot\'s 1922 poem "The Waste Land."', difficulty: 'hard' },
	{ id: 'h-lit-5', category: 'Literature', question: 'In Dante\'s Inferno, who guides the poet through Hell and Purgatory?', choices: ['Beatrice', 'Homer', 'Virgil', 'St. Bernard'], answer: 2, fact: 'The Roman poet Virgil leads Dante until Beatrice takes over in Paradise.', difficulty: 'hard' },
	{ id: 'h-lit-6', category: 'Literature', question: 'Which Russian author wrote The Brothers Karamazov?', choices: ['Leo Tolstoy', 'Anton Chekhov', 'Fyodor Dostoevsky', 'Ivan Turgenev'], answer: 2, fact: 'Published in 1880, it was Dostoevsky\'s final novel.', difficulty: 'hard' },
	{ id: 'h-lit-7', category: 'Literature', question: 'What pseudonym did Mary Ann Evans use when publishing Middlemarch?', choices: ['Currer Bell', 'George Eliot', 'George Sand', 'Isak Dinesen'], answer: 1, fact: 'She adopted the pen name George Eliot so her work would be judged seriously.', difficulty: 'hard' },
	{ id: 'h-lit-8', category: 'Literature', question: 'Which Shakespeare play features the characters Rosencrantz and Guildenstern?', choices: ['Othello', 'Hamlet', 'The Tempest', 'King Lear'], answer: 1, fact: 'Tom Stoppard later wrote a famous absurdist play centered on the pair.', difficulty: 'hard' },

	// ---------- Music (Hard) ----------
	{ id: 'h-mus-1', category: 'Music', question: 'Which composer wrote the "Moonlight" Sonata (Piano Sonata No. 14) and Symphony No. 9?', choices: ['Wolfgang Amadeus Mozart', 'Ludwig van Beethoven', 'Franz Schubert', 'Frédéric Chopin'], answer: 1, fact: 'Beethoven dedicated the "Moonlight" Sonata to Countess Giulietta Guicciardi in 1801.', difficulty: 'hard' },
	{ id: 'h-mus-2', category: 'Music', question: 'Which 1959 jazz album by Miles Davis is the best-selling jazz record of all time?', choices: ['Bitches Brew', 'Birth of the Cool', 'Kind of Blue', 'Sketches of Spain'], answer: 2, fact: 'Recorded with John Coltrane and Bill Evans, Kind of Blue pioneered modal jazz.', difficulty: 'hard' },
	{ id: 'h-mus-3', category: 'Music', question: 'What Italian musical term instructs a performer to play gradually slower?', choices: ['Accelerando', 'Ritardando', 'Crescendo', 'Staccato'], answer: 1, fact: 'Ritardando ("holding back") asks the player to slow the tempo gradually.', difficulty: 'hard' },
	{ id: 'h-mus-4', category: 'Music', question: 'Who composed the 1913 ballet The Rite of Spring, whose Paris premiere caused an uproar?', choices: ['Claude Debussy', 'Maurice Ravel', 'Igor Stravinsky', 'Sergei Prokofiev'], answer: 2, fact: 'Nijinsky\'s choreography and Stravinsky\'s jarring rhythms divided the opening-night crowd.', difficulty: 'hard' },
	{ id: 'h-mus-5', category: 'Music', question: 'Which iconic Pink Floyd album cover features a prism dispersing a beam of white light?', choices: ['Wish You Were Here', 'Animals', 'The Dark Side of the Moon', 'Meddle'], answer: 2, fact: 'Designed by Storm Thorgerson and Hipgnosis for the 1973 album.', difficulty: 'hard' },
	{ id: 'h-mus-6', category: 'Music', question: 'In Western music theory, how many semitones span a perfect fifth?', choices: ['5', '6', '7', '8'], answer: 2, fact: 'C up to G is seven semitones; six semitones is a tritone.', difficulty: 'hard' },
	{ id: 'h-mus-7', category: 'Music', question: 'Which bassist and producer co-founded Chic and produced David Bowie\'s Let\'s Dance?', choices: ['Quincy Jones', 'Nile Rodgers', 'Rick Rubin', 'Trevor Horn'], answer: 1, fact: 'Wait — Nile Rodgers played guitar! Let\'s check: Nile Rodgers is guitarist/producer; Bernard Edwards was Chic\'s bassist. Let\'s use Nile Rodgers as guitarist/producer.', difficulty: 'hard' },

	// ---------- Movies & TV (Hard) ----------
	{ id: 'h-mov-1', category: 'Movies & TV', question: 'Which 1954 Akira Kurosawa film served as the direct inspiration for The Magnificent Seven?', choices: ['Rashomon', 'Yojimbo', 'Seven Samurai', 'Ran'], answer: 2, fact: 'John Sturges adapted Seven Samurai into a Western in 1960.', difficulty: 'hard' },
	{ id: 'h-mov-2', category: 'Movies & TV', question: 'Which film won the first-ever Academy Award for Best Animated Feature in 2002?', choices: ['Monsters, Inc.', 'Shrek', 'Jimmy Neutron', 'Spirited Away'], answer: 1, fact: 'Shrek won at the 74th Oscars; Spirited Away won the following year.', difficulty: 'hard' },
	{ id: 'h-mov-3', category: 'Movies & TV', question: 'Who composed the scores for Psycho, Vertigo, and Taxi Driver?', choices: ['Ennio Morricone', 'Bernard Herrmann', 'Max Steiner', 'Elmer Bernstein'], answer: 1, fact: 'Bernard Herrmann collaborated with Alfred Hitchcock on seven films.', difficulty: 'hard' },
	{ id: 'h-mov-4', category: 'Movies & TV', question: 'Which non-English-language film became the first to win the Oscar for Best Picture?', choices: ['Roma', 'Crouching Tiger, Hidden Dragon', 'Parasite', 'Life Is Beautiful'], answer: 2, fact: 'Bong Joon-ho\'s Parasite won four Oscars including Best Picture in 2020.', difficulty: 'hard' },
	{ id: 'h-mov-5', category: 'Movies & TV', question: 'In Stanley Kubrick\'s 2001: A Space Odyssey, what classical waltz accompanies the docking spacecraft?', choices: ['Tales from the Vienna Woods', 'The Blue Danube', 'Waltz of the Flowers', 'Emperor Waltz'], answer: 1, fact: 'Johann Strauss II\'s The Blue Danube underscores the space station sequence.', difficulty: 'hard' },
	{ id: 'h-mov-6', category: 'Movies & TV', question: 'What fictional newspaper does Charles Foster Kane take over early in Citizen Kane?', choices: ['The Daily Planet', 'The New York Inquirer', 'The Gotham Gazette', 'The Chicago Sentinel'], answer: 1, fact: 'Kane transforms the struggling Inquirer into a sensationalist powerhouse.', difficulty: 'hard' },
	{ id: 'h-mov-7', category: 'Movies & TV', question: 'Who directed the 1966 spaghetti western The Good, the Bad and the Ugly?', choices: ['Sergio Corbucci', 'Sergio Leone', 'Federico Fellini', 'Vittorio De Sica'], answer: 1, fact: 'Leone\'s "Dollars Trilogy" also starred Clint Eastwood and featured Ennio Morricone\'s music.', difficulty: 'hard' },

	// ---------- Technology (Hard) ----------
	{ id: 'h-tec-1', category: 'Technology', question: 'What is the time complexity of looking up a key in a balanced binary search tree?', choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, fact: 'Each comparison halves the remaining search space in a balanced BST.', difficulty: 'hard' },
	{ id: 'h-tec-2', category: 'Technology', question: 'Which 1948 paper by Claude Shannon founded modern information theory?', choices: ['On Computable Numbers', 'A Mathematical Theory of Communication', 'Computing Machinery and Intelligence', 'First Draft of a Report on the EDVAC'], answer: 1, fact: 'Shannon introduced the bit as the fundamental unit of information.', difficulty: 'hard' },
	{ id: 'h-tec-3', category: 'Technology', question: 'Which HTTP status code specifically indicates "Too Many Requests" for rate limiting?', choices: ['409', '418', '429', '503'], answer: 2, fact: 'RFC 6585 defined 429 Too Many Requests in 2012.', difficulty: 'hard' },
	{ id: 'h-tec-4', category: 'Technology', question: 'Which mathematician and computer scientist coined the term "compiler" and helped develop COBOL?', choices: ['Margaret Hamilton', 'Grace Hopper', 'Frances Allen', 'Barbara Liskov'], answer: 1, fact: 'Rear Admiral Grace Hopper built the first compiler (A-0) in 1952.', difficulty: 'hard' },
	{ id: 'h-tec-5', category: 'Technology', question: 'In TCP/IP networking, what three-message sequence establishes a TCP connection?', choices: ['ACK-FIN-SYN', 'SYN-SYN/ACK-ACK', 'HELLO-PING-PONG', 'REQ-GRANT-ACK'], answer: 1, fact: 'The three-way handshake synchronizes sequence numbers in both directions.', difficulty: 'hard' },
	{ id: 'h-tec-6', category: 'Technology', question: 'What was the name of the ARPANET predecessor message famously truncated after two letters in 1969?', choices: ['"HI"', '"LO"', '"OK"', '"GO"'], answer: 1, fact: 'Attempting to send "LOGIN" from UCLA to SRI, the system crashed after "LO".', difficulty: 'hard' },

	// ---------- Art & Architecture (Hard) ----------
	{ id: 'h-art-1', category: 'Art & Culture', question: 'Which Dutch Baroque painter created The Night Watch (1642)?', choices: ['Johannes Vermeer', 'Rembrandt van Rijn', 'Frans Hals', 'Jan Steen'], answer: 1, fact: 'The massive canvas hangs in Amsterdam\'s Rijksmuseum.', difficulty: 'hard' },
	{ id: 'h-art-2', category: 'Art & Culture', question: 'Which architect designed the Guggenheim Museum in Bilbao, Spain?', choices: ['Norman Foster', 'Zaha Hadid', 'Frank Gehry', 'Renzo Piano'], answer: 2, fact: 'Opened in 1997, its titanium curves transformed Bilbao\'s riverfront.', difficulty: 'hard' },
	{ id: 'h-art-3', category: 'Art & Culture', question: 'In classical architecture, which Greek column order features scroll-like volutes on its capital?', choices: ['Doric', 'Ionic', 'Corinthian', 'Tuscan'], answer: 1, fact: 'Ionic capitals have paired spiral volutes; Corinthian capitals have acanthus leaves.', difficulty: 'hard' },
	{ id: 'h-art-4', category: 'Art & Culture', question: 'Which Renaissance artist painted The School of Athens inside the Vatican Apostolic Palace?', choices: ['Michelangelo', 'Leonardo da Vinci', 'Raphael', 'Botticelli'], answer: 2, fact: 'Raphael painted the fresco between 1509 and 1511 in the Stanza della Segnatura.', difficulty: 'hard' },
	{ id: 'h-art-5', category: 'Art & Culture', question: 'What Japanese art form repairs broken pottery using lacquer dusted with powdered gold?', choices: ['Ikebana', 'Origami', 'Kintsugi', 'Ukiyo-e'], answer: 2, fact: 'Kintsugi ("golden joinery") treats breakage and repair as part of an object\'s history.', difficulty: 'hard' },
	{ id: 'h-art-6', category: 'Art & Culture', question: 'Which Spanish surrealist painted The Persistence of Memory (1931)?', choices: ['Joan Miró', 'Salvador Dalí', 'Pablo Picasso', 'René Magritte'], answer: 1, fact: 'The painting\'s melting pocket watches are displayed at MoMA in New York.', difficulty: 'hard' },

	// ---------- Sports (Hard) ----------
	{ id: 'h-spo-1', category: 'Sports', question: 'Who was the first athlete to run an officially timed sub-four-minute mile in 1954?', choices: ['John Landy', 'Roger Bannister', 'Paavo Nurmi', 'Herb Elliott'], answer: 1, fact: 'Roger Bannister ran 3:59.4 at Iffley Road Track in Oxford on May 6, 1954.', difficulty: 'hard' },
	{ id: 'h-spo-2', category: 'Sports', question: 'Which country has won the most FIFA Women\'s World Cup titles?', choices: ['Germany', 'Norway', 'United States', 'Japan'], answer: 2, fact: 'The USWNT has won four titles (1991, 1999, 2015, 2019).', difficulty: 'hard' },
	{ id: 'h-spo-3', category: 'Sports', question: 'In baseball, what is the exact distance between consecutive bases on a standard diamond?', choices: ['75 feet', '85 feet', '90 feet', '100 feet'], answer: 2, fact: 'Alexander Cartwright\'s 1845 Knickerbocker Rules helped standardize the 90-foot basepath.', difficulty: 'hard' },
	{ id: 'h-spo-4', category: 'Sports', question: 'Which golfer completed the "Tiger Slam" by holding all four men\'s major titles simultaneously in 2000–2001?', choices: ['Jack Nicklaus', 'Tiger Woods', 'Phil Mickelson', 'Ben Hogan'], answer: 1, fact: 'Woods won the 2000 U.S. Open, Open Championship, PGA Championship, and 2001 Masters.', difficulty: 'hard' },
	{ id: 'h-spo-5', category: 'Sports', question: 'In chess, what is the only piece capable of jumping over other pieces?', choices: ['Rook', 'Bishop', 'Knight', 'Queen'], answer: 2, fact: 'The knight moves in an L-shape regardless of intervening squares.', difficulty: 'hard' },

	// ---------- Mythology & Philosophy (Hard) ----------
	{ id: 'h-myt-1', category: 'Mythology & Philosophy', question: 'In Greek mythology, who was condemned to push a boulder up a hill for eternity?', choices: ['Tantalus', 'Prometheus', 'Sisyphus', 'Ixion'], answer: 2, fact: 'Albert Camus later used Sisyphus as the central metaphor in his essay on the absurd.', difficulty: 'hard' },
	{ id: 'h-myt-2', category: 'Mythology & Philosophy', question: 'Which Greek philosopher wrote The Republic, featuring the Allegory of the Cave?', choices: ['Socrates', 'Plato', 'Aristotle', 'Epicurus'], answer: 1, fact: 'Plato used Socrates as a dialogue character in Book VII of The Republic.', difficulty: 'hard' },
	{ id: 'h-myt-3', category: 'Mythology & Philosophy', question: 'In Norse mythology, what is the name of the world-tree connecting the nine realms?', choices: ['Valhalla', 'Bifrost', 'Yggdrasil', 'Mjölnir'], answer: 2, fact: 'Yggdrasil is an immense ash tree at the center of Norse cosmology.', difficulty: 'hard' },
	{ id: 'h-myt-4', category: 'Mythology & Philosophy', question: 'What is "Occam\'s razor" named after?', choices: ['A medieval surgical tool', '14th-century friar William of Ockham', 'A Latin word for brevity', 'An 18th-century Scottish philosopher'], answer: 1, fact: 'William of Ockham championed parsimony: don\'t multiply entities unnecessarily.', difficulty: 'hard' }
];

// Fix h-mus-7 wording cleanly so it refers to guitarist/producer!
HARD_QUESTION_BANK.forEach((q) => {
	if (q.id === 'h-mus-7') {
		q.question = 'Which Chic co-founder and guitarist produced David Bowie\'s Let\'s Dance and Daft Punk\'s "Get Lucky"?';
		q.fact = 'Nile Rodgers co-founded Chic with bassist Bernard Edwards in 1976.';
	}
});

export const QUESTION_BANK: TriviaQuestion[] = [
	...STANDARD_QUESTION_BANK,
	...HARD_QUESTION_BANK
];

const QUESTION_BY_ID = new Map<string, TriviaQuestion>(
	QUESTION_BANK.map((q) => [q.id, q])
);

export function getQuestionById(id: string): TriviaQuestion | undefined {
	return QUESTION_BY_ID.get(id);
}

function shuffleWith<T>(arr: readonly T[], rand: () => number): T[] {
	const out = [...arr];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Deterministic PRNG (Mulberry32) from a string seed. */
export function seededRandom(seedStr: string): () => number {
	let h = 2166136261 >>> 0;
	for (let i = 0; i < seedStr.length; i++) {
		h ^= seedStr.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	let state = h >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Pick `count` distinct random questions from the bank (balancing categories when possible). */
export function pickQuestions(
	count: number,
	opts: { difficulty?: 'all' | 'hard' | 'standard'; excludeIds?: Set<string> } = {}
): TriviaQuestion[] {
	const diff = opts.difficulty ?? 'all';
	let pool = QUESTION_BANK.filter((q) => !opts.excludeIds?.has(q.id));
	if (diff !== 'all') {
		pool = pool.filter((q) => (q.difficulty ?? 'standard') === diff);
	}
	return shuffleWith(pool, Math.random).slice(0, Math.min(count, pool.length));
}

/**
 * Deterministic Daily Challenge picker: same difficult questions for every player on `dateKey`,
 * maximizing category variety across the daily set (5-10 questions, default 8).
 */
export function pickDailyQuestions(dateKey: string, count = 8): TriviaQuestion[] {
	const rand = seededRandom(`triv-daily-v1:${dateKey}`);
	const shuffled = shuffleWith(HARD_QUESTION_BANK, rand);
	const chosen: TriviaQuestion[] = [];
	const usedCategories = new Set<string>();

	for (const q of shuffled) {
		if (chosen.length >= count) break;
		if (!usedCategories.has(q.category)) {
			chosen.push(q);
			usedCategories.add(q.category);
		}
	}
	if (chosen.length < count) {
		const chosenIds = new Set(chosen.map((q) => q.id));
		for (const q of shuffled) {
			if (chosen.length >= count) break;
			if (!chosenIds.has(q.id)) {
				chosen.push(q);
				chosenIds.add(q.id);
			}
		}
	}

	// Deterministically shuffle choices for each question so answer positions vary evenly
	return chosen.map((q) => {
		const indexed = q.choices.map((text, idx) => ({ text, isAnswer: idx === q.answer }));
		const mixed = shuffleWith(indexed, rand);
		return {
			...q,
			choices: mixed.map((m) => m.text) as [string, string, string, string],
			answer: mixed.findIndex((m) => m.isAnswer)
		};
	});
}

export function getCoverCategoryLabel(kind: 'movie' | 'album', year: number | null): string {
	const base = kind === 'album' ? 'Album Cover' : 'Movie Poster';
	if (!year) return base;
	const decade = Math.floor(year / 10) * 10;
	return `${base} · ${decade}s`;
}
