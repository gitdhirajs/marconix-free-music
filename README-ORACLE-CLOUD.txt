MarconiX — Oracle Cloud 24/7 Web Hosting Guide
==============================================

1. Upload this ZIP to your Oracle Cloud Ubuntu VM (ARM64 or AMD64):
   scp -i <your-ssh-key> marconix-oracle-cloud.zip ubuntu@<YOUR_VM_IP>:~

2. SSH into your Oracle Cloud VM, unzip, and deploy in one command:
   ssh -i <your-ssh-key> ubuntu@<YOUR_VM_IP>
   sudo apt-get update && sudo apt-get install -y unzip
   rm -rf marconix-oracle-cloud
   unzip marconix-oracle-cloud.zip
   cd marconix-oracle-cloud
   chmod +x deploy-oracle-cloud.sh
   sudo ./deploy-oracle-cloud.sh

   (Optional — automatic free HTTPS with a custom domain or DuckDNS name pointing to your VM IP:)
   sudo ./deploy-oracle-cloud.sh yourname.duckdns.org

3. In Oracle Cloud Console -> Networking -> Virtual Cloud Networks ->
   your Subnet -> Security List -> Add Ingress Rules:
   - Source CIDR: 0.0.0.0/0, Protocol: TCP, Destination Port: 80
   - Source CIDR: 0.0.0.0/0, Protocol: TCP, Destination Port: 443

4. Open your VM's URL from any Phone, Tablet, or PC anytime!
   Check live server logs anytime with:
   sudo journalctl -u marconix -f
