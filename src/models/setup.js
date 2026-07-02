const { DataTypes } = require('sequelize');
const { setupSequelize } = require('../database');

const Setup = setupSequelize.define('Setup', {
    guildId: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
    },
    categoryId: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    textChannelId: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    messageId: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    voiceChannelId: {
        type: DataTypes.STRING,
        allowNull: false,
    }
}, {
    tableName: 'setup',
    timestamps: false,
});

module.exports = Setup;
