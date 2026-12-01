import subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
class RepoChecks(unittest.TestCase):
    def test_validate_repo_passes(self):
        r = subprocess.run([sys.executable, str(ROOT / "scripts/validate_repo.py")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
    def test_db_test_script_refuses_remote_hosts(self):
        r = subprocess.run(["bash", str(ROOT / "scripts/db-test.sh")], capture_output=True, text=True,
                           env={"PATH": "/usr/bin:/bin", "DATABASE_URL": "postgresql://u:p@db.example.com:5432/postgres"})
        self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
        self.assertIn("REFUSED", r.stderr)
if __name__ == "__main__": unittest.main()
