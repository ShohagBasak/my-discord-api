require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMembers
    ]
});

let presenceData = {}; 

// ডাটা সেভ করার একটি কমন ফাংশন
const savePresence = (presence) => {
    if (!presence) return;
    presenceData[presence.userId] = {
        username: presence.user.username,
        status: presence.status, // online, idle, dnd, offline
        activities: presence.activities.map(act => ({
            name: act.name,
            state: act.state || ""
        })),
        avatar: presence.user.displayAvatarURL({ dynamic: true, size: 512 })
    };
};

client.once('ready', async () => {
    console.log(`✅ Bot is online: ${client.user.tag}`);
    
    // বট চালু হওয়ার সময় সার্ভারের সবার বর্তমান স্ট্যাটাস একবার নিয়ে নেওয়া
    const guilds = client.guilds.cache.first(); 
    if (guilds) {
        const members = await guilds.members.fetch({ withPresences: true });
        members.forEach(member => {
            if (member.presence) savePresence(member.presence);
        });
        console.log("📊 Initial presence data cached!");
    }
});

// লাইভ আপডেট
client.on('presenceUpdate', (oldPresence, newPresence) => {
    if (newPresence) savePresence(newPresence);
});

// API এন্ডপয়েন্ট
app.get('/api/status/:id', (req, res) => {
    const userId = req.params.id;
    const userStatus = presenceData[userId];
    
    if (userStatus) {
        res.json({ success: true, data: userStatus });
    } else {
        // ইউজার যদি ডাটাতে না থাকে (অফলাইন)
        res.json({ success: true, data: { status: 'offline', activities: [] } });
    }
});

client.login(process.env.DISCORD_TOKEN);
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 API Server running on port ${PORT}`);
});