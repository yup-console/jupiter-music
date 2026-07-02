const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('Nightmode', {
        guildId: {
            type: DataTypes.STRING,
            primaryKey: true,
            allowNull: false
        },
        enabled: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    });
};
