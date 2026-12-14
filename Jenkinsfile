pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        NODE_ENV = 'test'
        JWT_SECRET = 'ci-test-jwt-secret-value'
        JWT_EXPIRES_IN = '1h'
        BCRYPT_COST = '4'
        COOKIE_SECURE = 'false'
    }

    stages {
        stage('Backend') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                    sh 'npm test'
                    sh 'npm run build'
                }
            }
        }
        stage('Frontend') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                    sh 'npm test'
                    sh 'npm run build'
                }
            }
        }
        stage('Images') {
            steps {
                sh 'docker compose build'
            }
        }
    }
}
