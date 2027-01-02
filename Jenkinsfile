pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '5', artifactNumToKeepStr: '3'))
    disableConcurrentBuilds()
    timestamps()
    timeout(time: 10, unit: 'MINUTES')
  }

  environment {
    VPS_HOST = '43.134.32.77'
    VPS_USER = 'ubuntu'
    APP_DIR  = '/opt/apps/soulmaps'
  }

  stages {
    stage('1. Checkout') {
      steps {
        checkout scm
        script {
          env.GIT_SHORT = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
        }
        echo "Deploying SoulMaps Web Showcase commit ${env.GIT_SHORT}"
      }
    }

    stage('2. Sync Repo & Security Audit') {
      steps {
        sshagent(credentials: ['vps-ssh-key']) {
          sh '''
            set -e
            ssh -o StrictHostKeyChecking=accept-new ${VPS_USER}@${VPS_HOST} '
              set -e
              cd /opt/apps/soulmaps
              git fetch origin main
              git reset --hard origin/main
              if git ls-files | grep -vE "(^|/)\\.env\\.example$" | grep -E "(^|/)\\.env($|\\.)|\\.pem$|\\.key$"; then
                echo "ERROR: Secret file tracked in git!"
                exit 1
              fi
              docker run --rm -v /opt/apps/soulmaps:/app -w /app/web node:22-alpine npm audit --omit=dev --audit-level=high
            '
          '''
        }
      }
    }

    stage('3. Build Static Showcase (web/dist)') {
      steps {
        sshagent(credentials: ['vps-ssh-key']) {
          sh '''
            set -e
            ssh -o StrictHostKeyChecking=accept-new ${VPS_USER}@${VPS_HOST} '
              set -e
              docker run --rm -v /opt/apps/soulmaps:/app -w /app/web node:22-alpine sh -c "npm ci && npm run build && rm -rf node_modules"
              test -f /opt/apps/soulmaps/web/dist/index.html
            '
          '''
        }
      }
    }

    stage('4. Live Health Check') {
      steps {
        sh '''
          curl -fsSI https://soulmaps.jodyys.web.id | head -n 5
        '''
      }
    }
  }

  post {
    always {
      deleteDir()
    }
    success {
      sshagent(credentials: ['vps-ssh-key']) {
        sh '''
          ssh -o StrictHostKeyChecking=accept-new ${VPS_USER}@${VPS_HOST} \
            "/opt/scripts/notify-telegram.sh '✅ Jenkins Deploy SUKSES\nProject: ${JOB_NAME} #${BUILD_NUMBER}\nCommit: ${GIT_SHORT}\nURL: https://soulmaps.jodyys.web.id'" || true
        '''
      }
    }
    failure {
      sshagent(credentials: ['vps-ssh-key']) {
        sh '''
          ssh -o StrictHostKeyChecking=accept-new ${VPS_USER}@${VPS_HOST} \
            "/opt/scripts/notify-telegram.sh '❌ Jenkins Deploy GAGAL\nProject: ${JOB_NAME} #${BUILD_NUMBER}\nCommit: ${GIT_SHORT}\nCek log: ${BUILD_URL}'" || true
        '''
      }
    }
  }
}
