const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, SlashCommandBuilder } = require('discord.js');
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Bot PokeQuiz está funcionando!');
});

app.listen(port, () => {
    console.log(`Servidor web escuchando en el puerto ${port}`);
});

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

const commands = [
    new SlashCommandBuilder()
        .setName('help')
        .setDescription('Muestra el manual de ayuda y los juegos disponibles.'),
    new SlashCommandBuilder()
        .setName('nombre')
        .setDescription('Adivina el nombre del Pokémon por su imagen.')
        .addStringOption(option =>
            option.setName('dificultad')
                .setDescription('Elige la dificultad del juego')
                .setRequired(true)
                .addChoices(
                    { name: 'Fácil (4 opciones)', value: 'facil' },
                    { name: 'Difícil (Escribir)', value: 'dificil' }
                )),
    new SlashCommandBuilder()
        .setName('tipo')
        .setDescription('Adivina el tipo del Pokémon.')
        .addStringOption(option =>
            option.setName('dificultad')
                .setDescription('Elige la dificultad del juego')
                .setRequired(true)
                .addChoices(
                    { name: 'Fácil (4 opciones)', value: 'facil' },
                    { name: 'Difícil (Escribir)', value: 'dificil' }
                )),
    new SlashCommandBuilder()
        .setName('evol')
        .setDescription('Adivina la evolución del Pokémon.')
        .addStringOption(option =>
            option.setName('dificultad')
                .setDescription('Elige la dificultad del juego')
                .setRequired(true)
                .addChoices(
                    { name: 'Fácil (4 opciones)', value: 'facil' },
                    { name: 'Difícil (Escribir)', value: 'dificil' }
                )),
    new SlashCommandBuilder()
        .setName('gen')
        .setDescription('Adivina a qué generación pertenece el Pokémon.')
        .addStringOption(option =>
            option.setName('dificultad')
                .setDescription('Elige la dificultad del juego')
                .setRequired(true)
                .addChoices(
                    { name: 'Fácil (4 opciones)', value: 'facil' },
                    { name: 'Difícil (Escribir)', value: 'dificil' }
                ))
];

client.once('ready', async () => {
    console.log(`¡Bot iniciado como ${client.user.tag}!`);
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    try {
        console.log('Registrando Slash Commands...');
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );
        console.log('¡Slash Commands registrados con éxito!');
    } catch (error) {
        console.error('Error registrando comandos:', error);
    }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;
    const difficulty = interaction.options.getString('dificultad') || 'facil';

    if (commandName === 'help') {
        const embed = new EmbedBuilder()
            .setTitle('📖 Manual de PokeQuiz')
            .setDescription(`¡Bienvenido al bot definitivo de trivia Pokémon! Aquí tienes todos los juegos disponibles usando los nuevos Comandos de Aplicación:\n\n` +
                `🔹 **/nombre** - Adivina el nombre del Pokémon viendo su imagen.\n` +
                `🔹 **/tipo** - Adivina el tipo principal o secundario del Pokémon.\n` +
                `🔹 **/evol** - Adivina en quién evoluciona el Pokémon mostrado.\n` +
                `🔹 **/gen** - Adivina a qué generación (1 a 9) pertenece el Pokémon.\n` +
                `🔹 **/help** - Muestra este manual.\n\n` +
                `💡 **Dificultades:** Al usar un comando de juego, **la propia interfaz de Discord te pedirá que elijas la dificultad**:\n` +
                `✅ **Fácil:** Te daré 4 opciones (A, B, C, D) y tú respondes escribiendo la letra correcta en el chat.\n` +
                `🔥 **Difícil:** ¡Sin pistas! Tendrás que escribir la respuesta exacta en el chat.`)
            .setColor('#E3350D')
            .setThumbnail('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png')
            .setFooter({ text: 'Inicia un juego escribiendo el comando "/" y seleccionando la opción.' });
        return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'nombre') {
        await interaction.deferReply();
        const ids = [];
        const numOpciones = difficulty === 'facil' ? 4 : 1;
        while (ids.length < numOpciones) {
            let numAleatorio = Math.floor(Math.random() * 1025) + 1;
            if (!ids.includes(numAleatorio)) ids.push(numAleatorio);
        }

        try {
            const respuestas = await Promise.all(ids.map(id => fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json())));
            const pokemonCorrecto = respuestas[0];
            const nombreCorrecto = pokemonCorrecto.name;
            const imagenCorrecta = pokemonCorrecto.sprites.other['official-artwork'].front_default || pokemonCorrecto.sprites.front_default;

            const embed = new EmbedBuilder()
                .setTitle('¿Quién es este Pokémon?')
                .setImage(imagenCorrecta)
                .setColor('#FFCC00');

            let letraCorrecta = '';

            if (difficulty === 'facil') {
                const opciones = respuestas.map(p => p.name);
                opciones.sort(() => Math.random() - 0.5);
                const letras = ['a', 'b', 'c', 'd'];
                letraCorrecta = letras[opciones.indexOf(nombreCorrecto)];

                embed.setDescription(`Modo **FÁCIL**: Mira las opciones y responde abajo.\n\n` +
                    `**A)** ${opciones[0].toUpperCase()}\n` +
                    `**B)** ${opciones[1].toUpperCase()}\n` +
                    `**C)** ${opciones[2].toUpperCase()}\n` +
                    `**D)** ${opciones[3].toUpperCase()}`)
                .setFooter({ text: 'Escribe la letra (ej: A) para responder en el chat.' });
            } else {
                embed.setDescription(`Modo **DIFÍCIL**: ¡Demuestra tu conocimiento!`)
                .setFooter({ text: 'Escribe el nombre del Pokémon (ej: Pikachu) en el chat.' });
            }

            await interaction.editReply({ embeds: [embed] });

            const filter = m => m.author.id === interaction.user.id;
            const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', m => {
                const userContent = m.content.toLowerCase().trim();
                let isCorrect = false;

                if (difficulty === 'facil') {
                    isCorrect = userContent === letraCorrecta || userContent === `!${letraCorrecta}` || userContent === `/${letraCorrecta}`;
                } else {
                    isCorrect = userContent === nombreCorrecto.toLowerCase() || userContent === `!${nombreCorrecto.toLowerCase()}` || userContent === `/${nombreCorrecto.toLowerCase()}`;
                }

                if (isCorrect) {
                    interaction.channel.send(`¡Felicidades ${m.author}! Has acertado, era **${nombreCorrecto.toUpperCase()}**.`);
                } else {
                    interaction.channel.send(`¡Oh no, ${m.author}! Esa no es la respuesta correcta. Era **${nombreCorrecto.toUpperCase()}**.`);
                }
            });

            collector.on('end', (collected, reason) => {
                if (reason === 'time') interaction.channel.send(`¡Tiempo agotado! Nadie lo adivinó. La respuesta correcta era **${nombreCorrecto.toUpperCase()}**.`);
            });

        } catch (error) {
            console.error(error);
            interaction.editReply('Ups, hubo un problema al obtener el Pokémon. Intenta de nuevo.');
        }
    }

    if (commandName === 'tipo') {
        await interaction.deferReply();
        try {
            const id = Math.floor(Math.random() * 1025) + 1;
            const data = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json());
            const nombrePokemon = data.name;
            const tiposCorrectos = data.types.map(t => t.type.name);
            const imagen = data.sprites.other['official-artwork'].front_default || data.sprites.front_default;

            const embed = new EmbedBuilder()
                .setTitle(`¿De qué tipo es ${nombrePokemon.toUpperCase()}?`)
                .setImage(imagen)
                .setColor('#FFCC00');

            let letraCorrecta = '';
            const todosLosTipos = ['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];

            if (difficulty === 'facil') {
                const tipoCorrecto = tiposCorrectos[Math.floor(Math.random() * tiposCorrectos.length)];
                const opciones = [tipoCorrecto];
                while (opciones.length < 4) {
                    const tipoAleatorio = todosLosTipos[Math.floor(Math.random() * todosLosTipos.length)];
                    if (!opciones.includes(tipoAleatorio)) opciones.push(tipoAleatorio);
                }
                opciones.sort(() => Math.random() - 0.5);
                const letras = ['a', 'b', 'c', 'd'];
                letraCorrecta = letras[opciones.indexOf(tipoCorrecto)];

                embed.setDescription(`Modo **FÁCIL**: Responde con la letra correcta en el chat.\n\n` +
                    `**A)** ${opciones[0].toUpperCase()}\n` +
                    `**B)** ${opciones[1].toUpperCase()}\n` +
                    `**C)** ${opciones[2].toUpperCase()}\n` +
                    `**D)** ${opciones[3].toUpperCase()}`)
                .setFooter({ text: 'Escribe la letra (ej: A) para responder.' });
            } else {
                embed.setDescription(`Modo **DIFÍCIL**: Escribe el tipo del Pokémon en el chat.`)
                .setFooter({ text: 'Escribe el tipo (ej: fuego).' });
            }

            await interaction.editReply({ embeds: [embed] });

            const filter = m => m.author.id === interaction.user.id;
            const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', m => {
                const userContent = m.content.toLowerCase().trim().replace(/^[!/]/, '');
                let isCorrect = (difficulty === 'facil') ? (userContent === letraCorrecta) : tiposCorrectos.includes(userContent);
                const tiposTexto = tiposCorrectos.join(' / ').toUpperCase();

                if (isCorrect) {
                    interaction.channel.send(`¡Correcto ${m.author}! ${nombrePokemon.toUpperCase()} es de tipo **${tiposTexto}**.`);
                } else {
                    interaction.channel.send(`¡Fallaste, ${m.author}! ${nombrePokemon.toUpperCase()} es en realidad de tipo **${tiposTexto}**.`);
                }
            });

            collector.on('end', (collected, reason) => {
                if (reason === 'time') interaction.channel.send(`¡Tiempo agotado! ${nombrePokemon.toUpperCase()} es de tipo **${tiposCorrectos.join(' / ').toUpperCase()}**.`);
            });
        } catch (error) {
            console.error(error);
            interaction.editReply('Hubo un error al obtener los tipos.');
        }
    }

    if (commandName === 'evol') {
        await interaction.deferReply();
        try {
            let evolutionFound = false;
            let pokemonBase, nextEvolutions, imagen;

            while (!evolutionFound) {
                const id = Math.floor(Math.random() * 500) + 1;
                const pokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json());
                const speciesData = await fetch(pokemonData.species.url).then(r => r.json());
                const evolutionData = await fetch(speciesData.evolution_chain.url).then(r => r.json());

                let currentStep = evolutionData.chain;
                while (currentStep) {
                    if (currentStep.species.name === pokemonData.name) {
                        if (currentStep.evolves_to.length > 0) {
                            pokemonBase = pokemonData.name;
                            nextEvolutions = currentStep.evolves_to.map(e => e.species.name);
                            imagen = pokemonData.sprites.other['official-artwork'].front_default || pokemonData.sprites.front_default;
                            evolutionFound = true;
                        }
                        break;
                    }
                    currentStep = currentStep.evolves_to[0];
                }
            }

            const embed = new EmbedBuilder()
                .setTitle(`¿En quién evoluciona ${pokemonBase.toUpperCase()}?`)
                .setImage(imagen)
                .setColor('#FFCC00');

            let letraCorrecta = '';

            if (difficulty === 'facil') {
                const nombreCorrecto = nextEvolutions[0];
                const falsosIds = [];
                while (falsosIds.length < 3) {
                    let idAleatorio = Math.floor(Math.random() * 1025) + 1;
                    if (!falsosIds.includes(idAleatorio)) falsosIds.push(idAleatorio);
                }
                const falsosData = await Promise.all(falsosIds.map(id => fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json())));
                const opciones = [nombreCorrecto, ...falsosData.map(p => p.name)];
                opciones.sort(() => Math.random() - 0.5);
                const letras = ['a', 'b', 'c', 'd'];
                letraCorrecta = letras[opciones.indexOf(nombreCorrecto)];

                embed.setDescription(`Modo **FÁCIL**: Responde con la letra correcta en el chat.\n\n` +
                    `**A)** ${opciones[0].toUpperCase()}\n` +
                    `**B)** ${opciones[1].toUpperCase()}\n` +
                    `**C)** ${opciones[2].toUpperCase()}\n` +
                    `**D)** ${opciones[3].toUpperCase()}`)
                .setFooter({ text: 'Escribe la letra para responder.' });
            } else {
                embed.setDescription(`Modo **DIFÍCIL**: ¡Adivina su evolución!`)
                .setFooter({ text: 'Escribe la evolución en el chat.' });
            }

            await interaction.editReply({ embeds: [embed] });

            const filter = m => m.author.id === interaction.user.id;
            const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', m => {
                const userContent = m.content.toLowerCase().trim().replace(/^[!/]/, '');
                let isCorrect = (difficulty === 'facil') ? (userContent === letraCorrecta) : nextEvolutions.includes(userContent);
                const evolTexto = nextEvolutions.join(' o ').toUpperCase();

                if (isCorrect) {
                    interaction.channel.send(`¡Correcto ${m.author}! ${pokemonBase.toUpperCase()} evoluciona en **${evolTexto}**.`);
                } else {
                    interaction.channel.send(`¡Ups, ${m.author}! La evolución correcta es **${evolTexto}**.`);
                }
            });

            collector.on('end', (collected, reason) => {
                if (reason === 'time') interaction.channel.send(`¡Tiempo agotado! La evolución de ${pokemonBase.toUpperCase()} es **${nextEvolutions.join(' o ').toUpperCase()}**.`);
            });
        } catch (error) {
            console.error(error);
            interaction.editReply('Hubo un error con la cadena de evolución.');
        }
    }

    if (commandName === 'gen') {
        await interaction.deferReply();
        try {
            const id = Math.floor(Math.random() * 1025) + 1;
            const pokemonData = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json());
            const speciesData = await fetch(pokemonData.species.url).then(r => r.json());
            
            const nombrePokemon = pokemonData.name;
            const genName = speciesData.generation.name; // Ej: "generation-i"
            const genNumber = genName.split('-')[1]; // "i", "ii"
            
            const romanToArabic = {
                'i': '1', 'ii': '2', 'iii': '3', 'iv': '4', 'v': '5', 
                'vi': '6', 'vii': '7', 'viii': '8', 'ix': '9'
            };
            const genCorrecta = romanToArabic[genNumber] || '0';
            const imagen = pokemonData.sprites.other['official-artwork'].front_default || pokemonData.sprites.front_default;

            const embed = new EmbedBuilder()
                .setTitle(`¿A qué generación (1 al 9) pertenece ${nombrePokemon.toUpperCase()}?`)
                .setImage(imagen)
                .setColor('#23d160');

            let letraCorrecta = '';

            if (difficulty === 'facil') {
                const opciones = [genCorrecta];
                while (opciones.length < 4) {
                    const rnd = Math.floor(Math.random() * 9) + 1;
                    if (!opciones.includes(rnd.toString())) opciones.push(rnd.toString());
                }
                opciones.sort(() => Math.random() - 0.5);
                const letras = ['a', 'b', 'c', 'd'];
                letraCorrecta = letras[opciones.indexOf(genCorrecta)];

                embed.setDescription(`Modo **FÁCIL**: Responde con la letra correcta en el chat.\n\n` +
                    `**A)** Generación ${opciones[0]}\n` +
                    `**B)** Generación ${opciones[1]}\n` +
                    `**C)** Generación ${opciones[2]}\n` +
                    `**D)** Generación ${opciones[3]}`)
                .setFooter({ text: 'Escribe la letra para responder.' });
            } else {
                embed.setDescription(`Modo **DIFÍCIL**: ¡Escribe el número de la generación (1, 2, 3...)!`)
                .setFooter({ text: 'Escribe el número en el chat.' });
            }

            await interaction.editReply({ embeds: [embed] });

            const filter = m => m.author.id === interaction.user.id;
            const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', m => {
                const userContent = m.content.toLowerCase().trim().replace(/^[!/]/, '');
                let isCorrect = (difficulty === 'facil') ? (userContent === letraCorrecta) : (userContent === genCorrecta);

                if (isCorrect) {
                    interaction.channel.send(`¡Fabuloso ${m.author}! ${nombrePokemon.toUpperCase()} es, en efecto, de la **Generación ${genCorrecta}**.`);
                } else {
                    interaction.channel.send(`¡Más suerte la próxima, ${m.author}! ${nombrePokemon.toUpperCase()} pertenece a la **Generación ${genCorrecta}**.`);
                }
            });

            collector.on('end', (collected, reason) => {
                if (reason === 'time') interaction.channel.send(`¡Tiempo agotado! ${nombrePokemon.toUpperCase()} es de la **Generación ${genCorrecta}**.`);
            });
        } catch (error) {
            console.error(error);
            interaction.editReply('Hubo un error al obtener la generación.');
        }
    }
});

client.login(process.env.DISCORD_TOKEN);