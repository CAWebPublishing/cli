# Restoring from a .sql/uploads backup
1) Map the .sql file and uploads directory to the container  
2) Include afterStart script

    ## .wp-env.override.json  
    ```
    "mappings": {  
        "wp-content/uploads": "./wp-content/uploads",
        "wp-content/mysql.sql": "./mysql.sql"  
    },
    "lifecycleScripts": {
        "afterStart": "npm run caweb run cli wp db import ./wp-content/mysql.sql"
    }
    ```
# Restoring from an All-In-One-Migration (AIOM) backup
*Requires the [AIOM](https://wordpress.org/plugins/all-in-one-wp-migration/) plugin* 
1) Put the AIOM plugin and any extensions in the ./wp-content/plugins/ directory
2) Put the AIOM file in the ./ai1wm-backups directory
3) Map the backups directory
4) Include afterStart script

    ## .wp-env.override.json  
    ```
    "plugins": {
        "./wp-content/plugins/all-in-one-wp-migration"
    },
    "mappings": {  
        "wp-content/ai1wm-backups": "./ai1wm-backups"
    },
    "lifecycleScripts": {
        "afterStart": "caweb run cli sh -c \"printf 'y\\nlocalhost\\n' | wp ai1wm restore aiom-backup.wpress\" --yes --quiet > /dev/null 2>&1"
    }
    ```