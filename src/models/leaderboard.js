const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('Leaderboard', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        guildId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        userId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        trackTitle: {
            type: DataTypes.STRING,
            allowNull: false
        },
        trackAuthor: {
            type: DataTypes.STRING,
            allowNull: false
        },
        timestamp: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    });
};
